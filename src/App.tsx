import {
  Fragment,
  isValidElement,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import ReaderWorkspace, { READER_WIDTH_MIN, SPLIT_MIN } from './ReaderWorkspace'
import { Composer } from './composer/Composer'
import { SessionStatusline } from './composer/SessionStatusline'
import { startingAttachmentReason } from './composer/ComposerActions'
import { useForegroundHandoff } from './composer/use-foreground-handoff'
import type { ComposerAttachment } from './composer/types'
import { compositionOver, keepingCaret } from './composer/keeping-caret'
import { attachesReference, mentionName, referredSession, textHasAttachment, type AttachmentRow, type TitleOf } from './composer/session-mentions'
import { useSessionMentions } from './composer/use-session-mentions'
import type { QueueHoldAction } from './composer/QueueHoldLine'
import { deliveryWait, queueHold, stoppedQueue } from './queue-hold'
import { sameAudioOwnerPin, type AudioOwnerPin } from '../shared/audio-owners'
import { DICTATION_OWNER_CHANGED_MESSAGE } from '../shared/dictation'
import {
  activeComposerPastes,
  applyComposerEdit,
  collapsedPasteLabel,
  collapsedPasteLineThreshold,
  composerInputValue,
  composerTextPosition,
  expandComposerPastes,
  hasComposerAcceptanceReceipt,
  isComposerPastePayload,
  mergeUnresolvedComposerPastes,
  pastedLineCount,
  prependComposerContent,
  queuedEditOwners,
  reconcileAcceptedComposerDrafts,
  reconcileComposerEdit,
  recoverPendingComposerDraft,
  resolveComposerPastes,
  writeComposerContent,
  writeComposerEdit,
} from './composer/composer-state'
import type {
  CollapsedPaste,
  ComposerAcceptanceReceipt,
  ComposerContent,
  ComposerDraft,
  ComposerDrafts,
  ComposerEdit,
  ComposerSubmission,
  UnresolvedComposerPaste,
} from './composer/composer-state'
import {
  ManagerAssistant,
  ORACLE_CONVERSATION_WIDTH_MIN,
  ORACLE_PANEL_WIDTH_MIN,
  OracleButton,
} from './ManagerAssistant'
import type { OracleControl, OracleIndicator } from './ManagerAssistant'
import { oracleCommand } from './oracle-command'
import {
  binding,
  bindingLabel,
  capturableCode,
  sameBinding,
  shortcutAcceptsBinding,
  shortcutDefaults,
} from './app-shortcuts'
import type { ShortcutBinding, ShortcutId } from './app-shortcuts'
import { AppSettingsDialog } from './settings/AppSettingsDialog'
import { SettingsPageNavigationContext } from './settings/settings-page-navigation'
import { ShellNavigation } from './rail/ShellNavigation'
import { DesktopRail } from './ui/v2/components/DesktopRail'
import type { RailOrderSettingProps } from './settings/RailOrderSetting'
import { DesktopPanel, type PanelTab } from './ui/v2/components/DesktopPanel'
import { PhoneNavBar, phoneSessionsId } from './ui/v2/components/PhoneNavBar'
import { publishFeatureEvent } from './features/events'
import { NotificationPanel } from './notifications/NotificationPanel'
import { useNotifications } from './notifications/use-notifications'
import { readScheduleLink } from './notifications/schedule-link'
import { HostMonitorView } from './host-monitor/HostMonitorView'
import { SchedulerView } from './scheduler/SchedulerView'
import { usePreviewFeature } from './preview-features'
import { SessionMessageFrom } from './SessionMessageFrom'
import { ConversationByline, ConversationResponding } from './ui/v2/components/ConversationByline'
import { ConversationAttachmentParagraph } from './ui/v2/components/ConversationAttachment'
import { remarkConversationAttachmentLines, SessionReferencesContext } from './ui/v2/conversation-attachments'
import { ConversationPermission } from './ui/v2/components/ConversationPermission'
import { emptyRuntimeSelection } from './settings/runtime-defaults'
import { StatuslineControls } from './settings/StatuslineControls'
import type {
  AccentTheme,
  StatuslineSettings,
} from './settings/types'
import { PreviewFeaturesProvider } from './PreviewFeaturesProvider'
import {
  dispatchAuthoritativeRefresh,
  DreamerRefreshOwner,
} from './OracleDreamer'
import { isManagerEvent } from '../shared/manager'
import type { ManagerClientDefaults, ManagerEvent, ManagerSessionRef } from '../shared/manager'
import type {
  CSSProperties,
  ChangeEvent,
  ClipboardEvent as ReactClipboardEvent,
  DragEvent as ReactDragEvent,
  FocusEvent as ReactFocusEvent,
  FormEvent,
  KeyboardEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  SyntheticEvent,
  TouchEvent as ReactTouchEvent,
} from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import {
  ArrowUp,
  Bell,
  BellOff,
  Bookmark,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsDownUp,
  Command,
  Eraser,
  Folder,
  FolderInput,
  FolderOpen,
  FileText,
  GitFork,
  ListTodo,
  LoaderCircle,
  Maximize2,
  Menu,
  MessageCircleQuestion,
  MessageSquare,
  Minimize2,
  MonitorCog,
  PanelRightOpen,
  Pencil,
  Plus,
  Plug,
  RefreshCw,
  Search,
  Settings,
  SquareTerminal,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { DocumentViewControls } from './DocumentViewControls'
import { HtmlPreview } from './HtmlPreview'
import { MarkdownCodeBlock } from './MarkdownCodeBlock'
import { MarkdownLink } from './external-link'
import { WorkspaceFileIcon } from './WorkspaceFileIcon'
import { KnowledgeRootSelector } from './KnowledgeRootSelector'
import {
  KnowledgeRootChoices,
  type KnowledgeRootChoice,
  type KnowledgeRootSession,
} from './KnowledgeRootChoices'
import {
  knowledgePositionForBinding,
  useSessionKnowledgeRoot,
} from './use-session-knowledge-root'
import { SessionActions } from './SessionActions'
import { ActivityFold } from './ActivityFold'
import { ActivityFocusHandoff } from './activity-focus'
import { ActivityRow } from './ActivityRow'
import { activityKindFromMessage, activityPresentation } from './activity-presentation'
import {
  activityFoldOpen,
  type ActivityFoldState,
  type ActivityFoldStates,
  activityLayout,
  itemCovering,
  summarizeActivity,
  transcriptItems,
  type ActivityNode,
} from './activity-runs'
import { SessionOriginBadge } from './SessionOriginBadge'
import { SessionOriginRunLink } from './SessionOriginRunLink'
import { SessionResources } from './SessionResources'
import {
  isSessionResourceCommandName,
  sessionResourceCommand,
  sessionResourceCommands,
  sessionResourceOwner,
  type SessionResourceTab,
} from './session-resource-commands'
import {
  SessionNavigation,
  SessionState,
  type PendingSessionCreation,
  type SessionCategoryActions,
} from './SessionNavigation'
import { useSessionListSensors } from './session-list-sensors'
import {
  CategoryNameDialog,
  DeleteCategoryDialog,
} from './SessionCategoryDialogs'
import { useSessionCategories, type FailureReport } from './use-session-categories'
import { discardRecordings, keepAudio, UNSAVED, type KeptAudio, type Origin } from './dictation/kept-audio'
import { UnfinishedRecording } from './dictation/UnfinishedRecording'
import { useLiveDictation } from './dictation/use-live-dictation'
import { scrollToEnd, type ScrollBoxWatch, watchScrollBox } from './scroll-box'
import { sessionListCollisions } from './session-list-collisions'
import { openName, readAddressOrigin, readTabMemory, rememberInTab } from './address-origin'
import { sessionListAnnouncements } from './session-list-announcements'
import {
  applySessionCategoryChange,
  newSessionCategoryId,
  sessionCategoryName,
  sessionCategoryOf,
  type SessionCategory,
  type SessionCategoryChange,
} from '../shared/session-categories'
import {
  categoryNewSession,
  forkAncestorOf,
  reorderSessionLaneWithHiddenFollowers,
  listsAsOpen,
  sessionNavigationView,
  stepVisibleSession,
  type SessionFilter,
} from './session-navigation-view'
import {
  executionModeName,
  orderSessionLane,
  pendingSessionPlacements,
  providerName,
  retainedSessionNotice,
  sessionKey,
  sessionPresentation,
  listedSessionPresentation,
  shortPath,
  taskSnapshot,
} from './session-presentation'
import type { SessionSort } from './session-presentation'
import { MermaidDiagram } from './MermaidDiagram.js'
import {
  breadcrumbSegments,
  resolveDocumentPath,
  resolveDocumentLink,
  scrollToDocumentFragment,
  scrollToDocumentHeading,
  isExternalSource,
  isReaderScroll,
  pushNavigation,
  rememberScroll,
  type NavigationEntry,
} from './markdown-navigation'
import remarkGfm from 'remark-gfm'
import { remarkSafeBreaks } from './remark-safe-breaks'
import { SideQuestionPanel } from './SideQuestions'
import { SettingsNotice } from './settings/SettingsNotice'
import { sideQuestionCommand } from './side-question-command'
import { phoneEnterCreatesNewline } from './enter-behavior'
import type { SideQuestionEntry, SideThread } from './SideQuestions'
import {
  SIDE_QUESTION_EARLIER_ANSWER_MAX_LENGTH,
  SIDE_QUESTION_EARLIER_LIMIT,
} from '../shared/side-question'
import type {
  AgentProvider,
  BackgroundTask,
  BackgroundTaskSnapshot,
  ChatMessage,
  ComputerSummary,
  DirectoryListing,
  HubWireEvent,
  ManagedSession,
  KnowledgeRoot,
  LastOpenedSession,
  SessionOpen,
  SessionKnowledgeBinding,
  SessionOrderSnapshot,
  SessionStatus,
  QueuedPrompt,
  UserInputReplyInput,
  SlashCommand,
  WorkspaceFile,
  WorkspaceListing,
  WorkspaceSearchResult,
} from '../shared/contracts'
import { parseSessionMessage, type SessionReferenceTarget } from '../shared/session-references'
import {
  hasActiveBackgroundTasks,
  hasForegroundTurn,
  hasRunningBackgroundAgent,
} from '../shared/background-tasks'
import { terminalSendOptions } from '../shared/send-policy'
import { turnEnded } from '../shared/session-unread'
import {
  createPendingEcho,
  nextPendingEchoDeadline,
  prunePendingEchoMap,
  unloggedPendingEchoes,
  type PendingEcho,
} from './pending-echo'
import {
  knowledgeAbsolutePath,
  normalizeKnowledgeRelativePath,
} from '../shared/knowledge-path'
import {
  deliveryUncertaintyFromError,
  SubmissionError,
  submissionReceiptFromError,
} from '../shared/submission-error'
import {
  sessionFileValidationError,
  supportsSessionFile,
} from '../shared/session-files'
import { devTunnelsUploadError } from './dev-tunnels-upload'
import {
  activateSession,
  cancelBackgroundTask,
  askSession,
  cancelSession,
  clearConversation,
  recoverConversation,
  createSession,
  deleteSession,
  closeSession,
  executeCommand,
  forkSession,
  getProviderRuntimeOptions,
  getPushSettings,
  getSession,
  readSessionMessages,
  sessionReadInFlight,
  SessionKnowledgeRequestError,
  listComputers,
  listCommands,
  listBackgroundTasks,
  readBackgroundTask,
  listKnowledgeEntries,
  listKnowledgeRoots,
  addKnowledgeRoot,
  deleteKnowledgeRoot,
  readKnowledgeFile,
  listDirectories,
  validateSessionDirectory,
  listSessionListing,
  type SessionListing,
  listWorkspace,
  moveSessionToTmux,
  removeQueuedPrompt,
  reorderQueuedPrompts,
  updateQueuedPrompt,
  dispatchQueuedPrompt,
  renameSession,
  readWorkspaceFile,
  restartSession,
  saveHiddenSessionVisibility,
  saveSessionHidden,
  saveSessionUnread,
  fetchSessionOrder,
  fetchSettingsProfile,
  importSettingsProfile,
  saveSettingsChanges,
  saveSessionOrderLane,
  bootstrapSessionOrder,
  fetchLastOpenedSession,
  saveLastOpenedSession,
  replyPermission,
  replyUserInput,
  sendMessage,
  searchWorkspace,
  setSessionNotificationsMuted,
  transcribeAudio,
  getTranscriptionOwner,
  uploadSessionFile,
  createSessionReference,
  skipFailedPrompt,
  probeHubConnection,
} from './api'
import {
  HUB_SIGN_IN_EXPIRED_MESSAGE,
  HubSignInExpiredError,
  hubSignInExpired,
  subscribeHubSignIn,
} from './hub-sign-in'
import {
  hubReadErrorMessage,
  isHubReadTimeout,
  isHubReadUnavailable,
  isHubUnreachable,
  preferredRefreshFailure,
  withinHubSnapshotTimeout,
} from './hub-reachability'
import { HUB_EVENT_KEEPALIVE } from '../shared/event-socket'
import { HUB_EVENT_MAX_RECONNECT_MS, hubEventReconnectDelay, watchHubEventSocket } from './hub-event-watchdog'
import { SignInExpiredNotice } from './SignInExpiredNotice'
import { ConnectionNotice } from './ConnectionNotice'
import { ErrorNotice } from './ErrorNotice'
import { noteConnectionDrop, sendConnectionDrop } from './connection-record'
import { type ConnectionCause, connectionNoticeDelay, firstLoadErrorMessage, isNoAnswerMessage } from './connection-cause'
import { innermostDialogFrame, subscribeDialogFrames } from './components/dialog-stack'
import {
  currentSessionEventSequence,
  nextSessionEventSequence,
  carrySnapshotTranscripts,
  projectSessionResponse,
  sessionResponseStartedAt,
} from './session-response-order'
import type { Appearance } from './appearance'
import {
  readLegacySettings,
  resolveAppearance,
  SettingsProfileClient,
  settingsProfileCacheKey,
  type SettingsCacheStorage,
  type SettingsProfileState,
  newDeviceId,
} from './settings-profile'
import {
  alertNotification,
  notificationAllowed,
  OracleNotifier,
  oracleNotificationTags,
} from '../shared/notifications'
import {
  DEFAULT_SESSION_PROVIDER,
  type AppearanceSetting,
  type NewSessionBackendSetting,
  type SettingsProfileKey,
  type SettingsProfileValues,
} from '../shared/settings-profile'
import { useKeepAwake } from './keep-awake'
import { knowledgeRestoreAction } from './knowledge-restore'
import {
  collapseKnowledgeFolder,
  expandKnowledgeFolder,
  knowledgeCrumbs,
  knowledgePathChain,
  knowledgeRootPath,
  knowledgeTreeRows,
  orderedWorkspaceEntries,
  type KnowledgeFolders,
} from './knowledge-tree'
import { composerMaximumHeight } from './composer-sizing'
import { appKeyboardOpen, appViewportGeometry, appViewportSettleDelays, resetStandaloneDocumentScroll } from './app-viewport'
import {
  activatePwaUpdate,
  clearSessionPushNotifications,
  clearPushNotifications,
  installedAsApp,
  PWA_UPDATE_EVENT,
  sessionNotificationTags,
} from './pwa'
import {
  attentionCount,
  nativeShell,
  onShellDeepLink,
  sendShellNotification,
  setShellBadge,
  withdrawShellNotifications,
} from './shell'
import {
  notificationState,
  ScheduleShellNotifier,
  shellNotifications,
  type SessionNotificationState,
} from './shell-notifications'
import { DialogFrame } from './components/DialogFrame'
import { CloseSessionDialog, RecentlyClosedDialog } from './RecentlyClosed'
import { useRecentlyClosed } from './use-recently-closed'
import { CLOSED_SESSION_RETENTION_DAYS } from '../shared/closed-sessions'
import { MessageTime } from './MessageTime'
import { drawnInParts } from './markdown-document/drawing'
import { useMarkdownDocument } from './markdown-document/use-markdown-document'
import { letGo, openMicrophone, type OpenMicrophone } from './microphone'
import { PauseFollowingContext } from './sent-message'
import { SentMessageContent } from './SentMessageContent'
import { SessionPatchReceiver } from './session-patches'
import { holdsTranscript, mergeTranscriptWindow, prependTranscriptPage } from './session-transcript'
import { prefetchCandidates } from './session-prefetch'
import { useSessionPrefetch } from './use-session-prefetch'
import { TRANSCRIPT_WINDOW } from '../shared/transcript-window'
import { BackgroundTasksDialog } from './features/background-tasks/BackgroundTasksDialog'
import { focusSessionActions, keepStatusRowFocus } from './session-actions-focus'
import { forkBlockedReason, forkUnsupported } from './session-fork'
import { backgroundTaskStopRequest } from './features/background-tasks/task-summary'
import {
  PermissionCard,
  StaleInteractionRecoveryCard,
  UserInputCard,
} from './features/prompts/PromptCards'
import { PlanApprovalCard } from './features/prompts/PlanApprovalCard'
import { NewSessionDialog, type SessionStartRequest } from './session-setup/NewSessionDialog'
import { ForkOrigin, ForkSessionDialog } from './session-setup/ForkSessionDialog'
import type { ForkSessionInput } from '../shared/session-fork'
import { RuntimeDialog } from './session-setup/RuntimeDialog'
import {
  compactTokens,
  computerProviders,
  newSessionRuntimeInput,
  switchesModelInPlace,
} from './session-setup/runtime-presentation'
import type {
  DefaultRuntimeSettings,
  DefaultSessionFolders,
} from './session-setup/types'
import { SessionStart, type StartingSession } from './SessionStart'
import {
  beginHeldDelivery,
  dropHeldQueue,
  forgetHeldPlace,
  holdMessage,
  holdsMessages,
  moveHeldQueue,
  nextHeldMessage,
  removeHeldMessage,
  resumeHeldDelivery,
  settleHeldDelivery,
  takeHeldMessage,
  type CapturedPairing,
  type HeldDeliveryOutcome,
  type HeldMessage,
  type HeldQueues,
} from './held-messages'

function scopedKnowledgeRoot(
  root: KnowledgeRoot,
  rootPath: string,
): KnowledgeRoot {
  const normalized = normalizeKnowledgeRelativePath(rootPath)
  if (normalized === knowledgeRootPath) {
    return root
  }
  return {
    ...root,
    name: normalized.split('/').at(-1) || root.name,
    path: knowledgeAbsolutePath(root.path, normalized),
  }
}

function knowledgeExpansionKey(rootId: string, rootPath: string): string {
  const normalized = normalizeKnowledgeRelativePath(rootPath)
  return normalized === knowledgeRootPath
    ? rootId
    : `${rootId}:${normalized}`
}

/** The child positions from `root` down to `element`, to find its twin in another copy of the same markup. */
function childSteps(root: Element, element: Element): number[] {
  const steps: number[] = []
  let node = element
  while (node !== root) {
    const parent: HTMLElement | null = node.parentElement
    if (!parent) break
    steps.unshift(Array.prototype.indexOf.call(parent.children, node))
    node = parent
  }
  return steps
}

function elementAtSteps(root: Element, steps: readonly number[]): Element | undefined {
  let node: Element | undefined = root
  for (const step of steps) node = node?.children[step]
  return node
}

// In a short v2 window the fork strip covers the status row's cell
// (ui/v2/composer.css). The row is outside the strip's containing block, so
// its height is copied for the strip to fill the whole cell. The row itself is
// followed too: crossing 960 px or toggling the status line replaces it.
function fillStatusRow(strip: HTMLDivElement | null) {
  const conversation = strip?.closest('.conversation')
  if (!strip || !conversation || typeof ResizeObserver !== 'function'
    || typeof MutationObserver !== 'function') return
  let row: Element | null = null
  const sizes = new ResizeObserver(() => {
    if (row) strip.style.setProperty('--session-line-row-size', `${row.getBoundingClientRect().height}px`)
  })
  const followRow = () => {
    const next = conversation.querySelector(':scope > :is(.phone-statusline, .web-statusline)')
    if (next === row) return
    if (row) sizes.unobserve(row)
    row = next
    if (row) sizes.observe(row)
    else strip.style.removeProperty('--session-line-row-size')
  }
  const rows = new MutationObserver(followRow)
  rows.observe(conversation, { childList: true })
  followRow()
  const stopKeepingFocus = keepStatusRowFocus(strip)
  return () => {
    sizes.disconnect()
    rows.disconnect()
    stopKeepingFocus?.()
  }
}

function isAudioFile(file: File): boolean {
  return (
    file.type.startsWith('audio/') ||
    file.type === 'video/mp4' ||
    /\.(?:aac|flac|m4a|mp3|mp4|ogg|wav|webm)$/i.test(file.name)
  )
}

let attachmentSequence = 0

function attachmentId(): string {
  attachmentSequence += 1
  return `attachment-${Date.now().toString(36)}-${attachmentSequence.toString(36)}-${Math.random().toString(36).slice(2)}`
}

const clipboardImageExtensions: Record<string, string> = {
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const normalizedClipboardFiles = new WeakMap<File, File>()

function normalizedClipboardFile(file: File): File {
  if (supportsSessionFile(file.name)) {
    return file
  }
  const extension = clipboardImageExtensions[file.type]
  if (!extension || /\.[^./\\]+$/.test(file.name)) {
    return file
  }
  const cached = normalizedClipboardFiles.get(file)
  if (cached) {
    return cached
  }
  const normalized = new File([file], `clipboard-image.${extension}`, {
    type: file.type,
    lastModified: file.lastModified,
  })
  normalizedClipboardFiles.set(file, normalized)
  return normalized
}

function pastedFiles(data: DataTransfer): File[] {
  const files = Array.from(data.files || [])
  if (files.length > 0) {
    return files.map(normalizedClipboardFile)
  }
  return Array.from(data.items || [])
    .filter((item) => item.kind === 'file')
    .flatMap((item) => {
      const file = item.getAsFile()
      return file ? [normalizedClipboardFile(file)] : []
    })
}

function attachmentSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MiB`
  }
  if (size >= 1024) {
    return `${Math.ceil(size / 1024)} KiB`
  }
  return `${size} B`
}

async function clipboardFileFingerprint(file: File): Promise<string> {
  const metadata = [
    file.name,
    file.type,
    file.size.toString(),
    file.lastModified.toString(),
  ]
  if (isAudioFile(file)) {
    return metadata.join('\u0000')
  }
  const buffer = typeof file.arrayBuffer === 'function'
    ? await file.arrayBuffer()
    : await new Response(file).arrayBuffer()
  let hash = 2_166_136_261
  for (const byte of new Uint8Array(buffer)) {
    hash ^= byte
    hash = Math.imul(hash, 16_777_619)
  }
  return [...metadata, (hash >>> 0).toString(36)].join('\u0000')
}

function recordingDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

const uncertainDeliveryWarning = 'This message may still be in the terminal. Check there before sending it again.'

const pendingSessionPrefix = 'pending-session-'
// Unique to this page, so nothing a previous page kept under a starting
// session's key is ever taken for one started here.
const pendingSessionPage = Date.now().toString(36)

/** A session still being started: it can be open, but it is no session yet. */
function isPendingSessionKey(key: string | undefined): boolean {
  return Boolean(key?.startsWith(pendingSessionPrefix) && !key.includes(':'))
}

/** Random rather than counted, as a computer never accepts one launch identity twice; works over plain HTTP too. */
function newLaunchId(): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  return `session-start-${[...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

/** A held message on its way to the session it was written for. */
type HeldSubmission = { session: ManagedSession; message: HeldMessage }
const retiredPairingMessage = 'The computer pairing changed. Start a new session to use the current pairing.'
/** What Enter, Send or Queue asked for while dictating, done once the final words are stored. */
type DeferredDictationSend = { key: string; action: 'send' | 'queue' | 'save-edit' }
/** Where a category move made with the keyboard reports a refusal, and what follows its end. */
type KeyboardMoveSettlement = { report: FailureReport; settled: (committed: boolean) => void }
/** A category move the hub refused: what it said, and the row and category it left the session in. */
type RefusedCategoryMove = { message: string; key: string; categoryId?: string }
/** How the last fork of a parent ended, said in the parent's conversation. */
type ForkOutcome = {
  message: string
  /** The fork made, for Open: only what finds it. A record of the fork, not of the child's state. */
  child?: Pick<ManagedSession, 'computerId' | 'id' | 'title'>
  /** Refused for certain, so Try again reopens the dialog. */
  retry?: true
}

function slashShortcut(value: string): string {
  const parts = value.split(/[-_]/)
  return parts.length > 1
    ? parts
    .map((part) => part[0] || '')
    .join('')
    .toLowerCase()
    : ''
}

const SIDEBAR_WIDTH_KEY = 'agentic-remote:sidebar-width'
const SIDEBAR_WIDTH_DEFAULT = 320
const SIDEBAR_WIDTH_MIN = 220
const SIDEBAR_WIDTH_MAX = 560
const SESSION_NAVIGATION_STORAGE_KEY = 'agentic-remote:session-navigation-v1'
const LAST_OPENED_STORAGE_KEY = 'agentic-remote:last-opened-session'
// How long a page started without a session in its address waits for the hub
// to say which one was last opened, before it settles for this browser's own.
const HUB_LAST_OPENED_WAIT_MS = 1_500
// How long looking at a session waits for the hub to show it unread. Its mark
// follows the session event within moments; a first snapshot can take longer.
const READ_INTENT_MS = 15_000

function clampSidebarWidth(value: number): number {
  return Math.min(Math.max(Math.round(value), SIDEBAR_WIDTH_MIN), SIDEBAR_WIDTH_MAX)
}

function readStoredSidebarWidth(): number | undefined {
  try {
    const stored = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY))
    return Number.isFinite(stored) && stored > 0
      ? clampSidebarWidth(stored)
      : undefined
  } catch {
    return undefined
  }
}

function readStoredSessionNavigation(): {
  query: string
  filter: SessionFilter
} {
  const fallback = { query: '', filter: 'all' as const }
  try {
    const raw = localStorage.getItem(SESSION_NAVIGATION_STORAGE_KEY)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    const query = Reflect.get(parsed as object, 'query')
    const filter = Reflect.get(parsed as object, 'filter')
    if (
      typeof query !== 'string'
      || !['all', 'attention', 'working', 'unread'].includes(String(filter))
    ) return fallback
    return { query, filter: filter as SessionFilter }
  } catch {
    return fallback
  }
}

function readStoredOrder<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

/**
 * Remembering something is a convenience, and storage is not always there to
 * remember it in. Safari with cookies blocked throws on the first access, and
 * a full quota throws on the write; both happen inside effects, where an
 * exception unmounts the whole tree and leaves a blank page. Reads were
 * already guarded, so the writes are guarded the same way.
 */
function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Losing a remembered preference is not a reason to take the app down.
  }
}

function clearStored(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // As above.
  }
}

const declinedFailurePrefix = 'agentic-remote:composer-declined:'

function readDeclinedFailures(): Map<string, string> {
  const declined = new Map<string, string>()
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const name = localStorage.key(index)
      const stamp = name?.startsWith(declinedFailurePrefix) ? localStorage.getItem(name) : null
      if (name && stamp) declined.set(name.slice(declinedFailurePrefix.length), stamp)
    }
  } catch {
    // Unreadable storage remembers nothing, as with the other records.
  }
  return declined
}

// #1052: a token answers a failure under its current name or under one the
// hub says it had before a resend renamed it.
function answersFailure(
  token: string | undefined,
  failed: { content: string, failedAt?: string, replaces?: string[] } | undefined,
): boolean {
  if (token === undefined || !failed) return false
  return token === (failed.failedAt || failed.content) || failed.replaces?.includes(token) === true
}

type CapturedTranscriptionOwner = { owner: AudioOwnerPin | undefined } | { error: unknown }

const settingNames: Record<SettingsProfileKey, string> = {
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

/** Storage that may be blocked outright, as some private modes do. */
function browserStorage(kind: 'localStorage' | 'sessionStorage'): SettingsCacheStorage {
  try {
    const storage = window[kind]
    if (storage) return storage
  } catch {
    // Fall through to a store that keeps nothing.
  }
  return { getItem: () => null, setItem: () => undefined }
}

function createSettingsProfileClient(): SettingsProfileClient {
  const local = browserStorage('localStorage')
  return new SettingsProfileClient({
    transport: {
      fetch: fetchSettingsProfile,
      update: saveSettingsChanges,
      import: importSettingsProfile,
    },
    storage: local,
    legacy: () => readLegacySettings(local, browserStorage('sessionStorage')),
  })
}

const prefersLightQuery = '(prefers-color-scheme: light)'

function subscribePrefersLight(notify: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => undefined
  const media = window.matchMedia(prefersLightQuery)
  media.addEventListener?.('change', notify)
  return () => media.removeEventListener?.('change', notify)
}

function prefersLightNow(): boolean {
  return typeof window.matchMedia === 'function' && Boolean(window.matchMedia(prefersLightQuery)?.matches)
}

const drawerQuery = '(max-width: 960px)'

/** Whether the sidebar is the drawer that slides over everything. */
function drawerIsOverlay(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia(drawerQuery).matches
    : window.innerWidth <= 960
}

function settingsNotice(state: SettingsProfileState): string | undefined {
  if (state.conflicts.length) {
    const names = state.conflicts.map((key) => settingNames[key])
    return `${names.join(', ')} ${names.length === 1 ? 'was' : 'were'} changed on another device first, so this device now uses that choice.`
  }
  if (!state.refused) return undefined
  return state.refusedKey
    ? `${settingNames[state.refusedKey]} wasn’t saved: ${state.refused}`
    : `Couldn’t save a setting: ${state.refused}`
}

function currentAppViewportGeometry(keyboardOpen: boolean) {
  if (typeof window === 'undefined') {
    return { fillsWindow: false, fillsScreen: false, height: 800, offsetTop: 0 }
  }
  const viewport = window.visualViewport
  return appViewportGeometry({
    innerHeight: window.innerHeight,
    visualHeight: viewport?.height,
    visualOffsetTop: viewport?.offsetTop,
    layoutWidth: document.documentElement.clientWidth || window.innerWidth,
    standalone: installedAsApp(),
    keyboardOpen,
  })
}

type ComposerHistoryState = {
  messages: string[]
  index: number
  draft: string
  draftPastes: CollapsedPaste[]
}

type ComposerPersistenceResult =
  | { ok: true }
  | { ok: false; error: string }

type ComposerStorageSnapshot = {
  drafts: ComposerDrafts
  legacyDrafts: Record<string, string>
  legacyPastes: Record<string, unknown[]>
  queuedEdits: Record<string, string>
  queuedDispatches: Record<string, string>
  receipts: ComposerAcceptanceReceipt[]
  generationPresent: boolean
  failureStamps: Record<string, string>
  recoveredContents: Record<string, string>
}

const composerDraftsStorageKey = 'agentic-remote:composer-drafts-v2'
const composerAttachmentsStorageKey = 'agentic-remote:composer-attachments-v1'
const queuedEditsStorageKey = 'agentic-remote:queued-edit'
const queuedDispatchPendingStorageKey = 'agentic-remote:queued-dispatch-pending'
// Set the first time this build persists, and never cleared. Its presence is
// what tells a first upgrade from a return to one.
const composerDraftsGenerationKey = 'agentic-remote:composer-drafts-generation'
const composerAcceptanceReceiptLimit = 64
let collapsedPasteKeySequence = 0

function newCollapsedPasteKey(): string {
  collapsedPasteKeySequence += 1
  return `${Date.now().toString(36)}-${collapsedPasteKeySequence.toString(36)}-${Math.random().toString(36).slice(2)}`
}

class ComposerStorageFormatError extends Error {
  constructor(key: string, detail: string) {
    super(`${key}: ${detail}`)
    this.name = 'ComposerStorageFormatError'
  }
}

function isComposerObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isComposerOwnerKey(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }
  const separator = value.indexOf(':')
  return separator > 0 && separator < value.length - 1
}

function isComposerRecord(value: unknown, item: (value: unknown) => boolean): boolean {
  return isComposerObject(value) &&
    Object.entries(value).every(([key, entry]) => isComposerOwnerKey(key) && item(entry))
}

function isStoredComposerPaste(value: unknown): boolean {
  if (!isComposerObject(value)) {
    return false
  }
  const { key, start, unresolved } = value
  if (!isComposerPastePayload(value)) {
    return false
  }
  // A missing or displaced anchor is recoverable, not evidence that its
  // payload can be discarded. Wrong structural types are not a valid record.
  return (key === undefined || typeof key === 'string') &&
    (start === undefined || Number.isInteger(start)) &&
    (unresolved === undefined || typeof unresolved === 'boolean')
}

function isStoredComposerContent(value: unknown): value is Record<string, unknown> {
  return isComposerObject(value) && typeof value.text === 'string' &&
    Array.isArray(value.pastes) && value.pastes.every(isStoredComposerPaste)
}

function isStoredComposerDraft(value: unknown): boolean {
  if (!isStoredComposerContent(value)) {
    return false
  }
  const pending = value.pendingSubmission
  const unresolved = value.unresolvedPastes
  const unresolvedKeys = Array.isArray(unresolved)
    ? unresolved.flatMap((paste) =>
        isComposerObject(paste) && typeof paste.key === 'string' ? [paste.key] : [])
    : []
  const queuedEdit = value.queuedEdit
  return (value.deliveryUncertain === undefined || typeof value.deliveryUncertain === 'boolean') &&
    (queuedEdit === undefined || (
      isComposerObject(queuedEdit) &&
      typeof queuedEdit.promptId === 'string' && queuedEdit.promptId.length > 0 &&
      (queuedEdit.dispatchPending === undefined ||
        typeof queuedEdit.dispatchPending === 'boolean') &&
      (queuedEdit.attachmentIds === undefined || (
        Array.isArray(queuedEdit.attachmentIds) &&
        queuedEdit.attachmentIds.every((id) =>
          typeof id === 'string' && id.length > 0,
        ) &&
        new Set(queuedEdit.attachmentIds).size === queuedEdit.attachmentIds.length
      ))
    )) &&
    (unresolved === undefined ||
      (Array.isArray(unresolved) && unresolved.every((paste) =>
        isComposerObject(paste) && typeof paste.key === 'string' &&
        paste.key.length > 0 && isComposerPastePayload(paste),
      ) && new Set(unresolvedKeys).size === unresolved.length)) &&
    (pending === undefined || (
      isStoredComposerContent(pending) &&
      typeof pending.id === 'string' && pending.id.length > 0 &&
      typeof pending.text === 'string' && pending.text.length > 0 &&
      (pending.originKey === undefined || isComposerOwnerKey(pending.originKey)) &&
      (pending.acknowledgesFailure === undefined || typeof pending.acknowledgesFailure === 'string') &&
      (pending.queuedPromptId === undefined ||
        (typeof pending.queuedPromptId === 'string' && pending.queuedPromptId.length > 0)) &&
      (pending.accepted === undefined || typeof pending.accepted === 'boolean')
    ))
}

function readComposerStorageValue<T>(
  key: string,
  missing: T,
  valid: (value: unknown) => boolean,
): { value: T; present: boolean } {
  const raw = localStorage.getItem(key)
  if (raw === null) {
    return { value: missing, present: false }
  }
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new ComposerStorageFormatError(key, 'invalid JSON')
  }
  if (!valid(value)) {
    throw new ComposerStorageFormatError(key, 'invalid saved composer schema')
  }
  return { value: value as T, present: true }
}

function readComposerStorageSnapshot(): ComposerStorageSnapshot {
  const generation = readComposerStorageValue<
    1 | { version: 1; accepted: ComposerAcceptanceReceipt[] }
  >(composerDraftsGenerationKey, 1, (value) =>
    value === 1 || (isComposerObject(value) && value.version === 1 &&
      Array.isArray(value.accepted) && value.accepted.length <= composerAcceptanceReceiptLimit &&
      value.accepted.every((receipt) => isComposerObject(receipt) &&
        isComposerOwnerKey(receipt.key) &&
        typeof receipt.id === 'string' && receipt.id.length > 0)),
  )
  const strings = (value: unknown) => isComposerRecord(value, (entry) => typeof entry === 'string')
  const queuedOwners = (value: unknown) => isComposerRecord(
    value, (entry) => typeof entry === 'string' && entry.length > 0,
  )
  return {
    drafts: readComposerStorageValue<ComposerDrafts>(
      composerDraftsStorageKey, {}, (value) => isComposerRecord(value, isStoredComposerDraft),
    ).value,
    legacyDrafts: readComposerStorageValue<Record<string, string>>(
      'agentic-remote:composer-drafts', {}, strings,
    ).value,
    legacyPastes: readComposerStorageValue<Record<string, unknown[]>>(
      'agentic-remote:composer-pastes', {}, (value) => isComposerRecord(
        value, (entry) => Array.isArray(entry) && entry.every(isStoredComposerPaste),
      ),
    ).value,
    queuedEdits: readComposerStorageValue<Record<string, string>>(
      queuedEditsStorageKey, {}, queuedOwners,
    ).value,
    queuedDispatches: readComposerStorageValue<Record<string, string>>(
      queuedDispatchPendingStorageKey, {}, queuedOwners,
    ).value,
    failureStamps: readComposerStorageValue<Record<string, string>>(
      'agentic-remote:composer-draft-failures', {}, strings,
    ).value,
    recoveredContents: readComposerStorageValue<Record<string, string>>(
      'agentic-remote:composer-draft-recovered', {}, strings,
    ).value,
    receipts: generation.value === 1 ? [] : generation.value.accepted,
    generationPresent: generation.present,
  }
}

function composerReadFailureMessage(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error)
  return `Saved drafts could not be read (${detail}). Copy new text and reload after storage is available.`
}

function readComposerAttachments(
  drafts: ComposerDrafts,
): Record<string, ComposerAttachment[]> {
  try {
    const raw = localStorage.getItem(composerAttachmentsStorageKey)
    if (!raw) {
      return {}
    }
    const parsed: unknown = JSON.parse(raw)
    if (!isComposerRecord(parsed, (value) =>
      Array.isArray(value) && value.every((attachment) =>
        isComposerObject(attachment) &&
        typeof attachment.id === 'string' && attachment.id.length > 0 &&
        typeof attachment.name === 'string' && attachment.name.length > 0 &&
        typeof attachment.size === 'number' && attachment.size >= 0 &&
        Number.isFinite(attachment.size) &&
        (
          attachment.migratedFrom === undefined ||
          (
            typeof attachment.migratedFrom === 'string' &&
            attachment.migratedFrom.length > 0
          )
        ) &&
        (
          (typeof attachment.promptText === 'string' && attachment.promptText.length > 0) ||
          (attachment.promptText === undefined && attachment.reference !== undefined)
        ) &&
        (
          attachment.reference === undefined ||
          (
            isComposerObject(attachment.reference) &&
            [attachment.reference.mentionedAs ?? []].flat().every((title) => typeof title === 'string') &&
            typeof attachment.reference.computerId === 'string' &&
            typeof attachment.reference.sessionId === 'string'
          )
        ) &&
        (attachment.summaryOnly === undefined || typeof attachment.summaryOnly === 'string'),
      ))) {
      return {}
    }
    return Object.fromEntries(
      Object.entries(parsed as Record<string, Array<Pick<
        ComposerAttachment, 'id' | 'name' | 'size' | 'migratedFrom' | 'promptText' | 'reference' | 'summaryOnly'
      >>>).flatMap(([ownerKey, attachments]) => {
        const draft = drafts[ownerKey]
        const restored = attachments
          .filter((attachment) => composerDraftContainsAttachment(draft, attachment, attachments))
          .map((attachment) => {
            const separator = ownerKey.indexOf(':')
            return {
              ...attachment,
              ownerKey,
              computerId: ownerKey.slice(0, separator),
              sessionId: ownerKey.slice(separator + 1),
              ...(attachment.promptText === undefined
                ? notAddedYet
                : { status: 'attached' as const }),
            }
          })
        return restored.length > 0 ? [[ownerKey, restored]] : []
      }),
    )
  } catch {
    return {}
  }
}

/** A reference whose file is not in its draft, which can still be asked for. */
const notAddedYet = { status: 'failed', error: 'Not added yet. Retry to add it.', retryable: true } as const

function composerDraftContainsAttachment(
  draft: ComposerDraft | undefined,
  attachment: AttachmentRow,
  rows: readonly AttachmentRow[],
  titleOf: TitleOf = () => undefined,
): boolean {
  return textHasAttachment(draft?.text ?? '', attachment, rows, titleOf) || (
    draft?.pendingSubmission?.accepted !== true &&
    textHasAttachment(draft?.pendingSubmission?.text ?? '', attachment, rows, titleOf)
  )
}

function readComposerDrafts(snapshot: ComposerStorageSnapshot): ComposerDrafts {
  const stored = snapshot.drafts
  const result: ComposerDrafts = {}
  const receipts = snapshot.receipts
  const acceptedLegacySnapshots: Record<string, string> = {}
  for (const [key, candidate] of Object.entries(stored)) {
    const decoded = resolveComposerPastes(candidate.text, candidate.pastes, key)
    const draft: ComposerDraft = {
      text: candidate.text,
      pastes: decoded.pastes,
    }

    const savedUnresolved = candidate.unresolvedPastes
    if (savedUnresolved || decoded.unresolvedPastes.length > 0) {
      draft.unresolvedPastes = mergeUnresolvedComposerPastes(
        savedUnresolved, decoded.unresolvedPastes,
      )
    }
    if (candidate.deliveryUncertain === true) {
      draft.deliveryUncertain = true
    }
    if (
      candidate.queuedEdit &&
      typeof candidate.queuedEdit.promptId === 'string' &&
      candidate.queuedEdit.promptId
    ) {
      draft.queuedEdit = {
        promptId: candidate.queuedEdit.promptId,
        ...(candidate.queuedEdit.dispatchPending === true ? { dispatchPending: true } : {}),
        ...(candidate.queuedEdit.attachmentIds?.length
          ? { attachmentIds: candidate.queuedEdit.attachmentIds }
          : {}),
      }
    }
    const pending = candidate.pendingSubmission
    let unresolvedPending: UnresolvedComposerPaste[] = []
    if (pending) {
      const decodedPending = resolveComposerPastes(
        pending.text, pending.pastes, `${key}:submission:${pending.id}`,
      )
      unresolvedPending = decodedPending.unresolvedPastes
      draft.pendingSubmission = {
        id: pending.id,
        ...(typeof pending.originKey === 'string' ? { originKey: pending.originKey } : {}),
        text: pending.text,
        pastes: decodedPending.pastes,
        ...(typeof pending.acknowledgesFailure === 'string'
          ? { acknowledgesFailure: pending.acknowledgesFailure }
          : {}),
        ...(typeof pending.queuedPromptId === 'string' && pending.queuedPromptId
          ? { queuedPromptId: pending.queuedPromptId }
          : {}),
      }
      if (draft.pendingSubmission.queuedPromptId) {
        draft.queuedEdit = {
          promptId: draft.pendingSubmission.queuedPromptId,
          dispatchPending: true,
          ...(candidate.queuedEdit?.attachmentIds?.length
            ? { attachmentIds: candidate.queuedEdit.attachmentIds }
            : {}),
        }
      }
    }
    if (draft.pendingSubmission && hasComposerAcceptanceReceipt(receipts, key, draft.pendingSubmission)) {
      const beforeAcceptance = recoverPendingComposerDraft(draft)
      acceptedLegacySnapshots[key] = expandComposerPastes(
        beforeAcceptance.text,
        beforeAcceptance.pastes,
      )
      draft.pendingSubmission.accepted = true
    }
    if (!draft.pendingSubmission?.accepted && unresolvedPending.length > 0) {
      draft.unresolvedPastes = mergeUnresolvedComposerPastes(
        draft.unresolvedPastes, unresolvedPending,
      )
    }
    const recovered = draft.pendingSubmission?.accepted
      ? draft
      : recoverPendingComposerDraft(draft)
    if (recovered.text || recovered.queuedEdit ||
        recovered.pendingSubmission?.accepted || recovered.unresolvedPastes?.length) {
      result[key] = recovered
    }
  }
  const legacy = readLegacyComposerDrafts(snapshot)
  // An older build writes only the legacy key, so after a rollback and back
  // again its drafts are the newer ones -- and taking this state whenever it
  // held anything at all wrote the stale copy straight back over them. Where
  // the two disagree about a session, the legacy text is what was written
  // last.
  // Whether this build has ever written here. Without it, a legacy map and a
  // v2 map are the same picture whether this is a first upgrade or a return
  // from one -- and the two want opposite answers. On a first upgrade the
  // legacy map is everything there is. On a return, the older build has been
  // writing it in full ever since, so a session it holds nothing for is one
  // whose draft was sent or cleared over there, and keeping ours brought that
  // draft back from the dead.
  const returning = snapshot.generationPresent
  if (returning) {
    for (const key of Object.keys(result)) {
      if (!legacy[key] && !result[key].queuedEdit) {
        delete result[key]
      }
    }
  }
  for (const [key, draft] of Object.entries(legacy)) {
    const mine = result[key]
    // The legacy copy may still contain the accepted submission if cleanup
    // stopped between writes. Only this exact old snapshot is superseded;
    // writing from an older build still wins when it differs.
    if (mine?.pendingSubmission?.accepted && acceptedLegacySnapshots[key] === draft.text) {
      continue
    }
    // An unconfirmed queued send keeps its target even if compatibility writes
    // were interrupted. A plain legacy draft cannot authorize another send.
    if (mine?.queuedEdit?.dispatchPending && !mine.pendingSubmission?.accepted) {
      continue
    }
    if (!mine || expandComposerPastes(mine.text, mine.pastes) !== draft.text) {
      result[key] = {
        ...draft,
        ...(mine?.queuedEdit ? { queuedEdit: mine.queuedEdit } : {}),
        ...(mine?.pendingSubmission?.accepted ? { pendingSubmission: mine.pendingSubmission } : {}),
      }
    }
  }
  return Object.keys(result).length > 0 ? result : legacy
}

function readLegacyComposerDrafts(
  snapshot: ComposerStorageSnapshot,
): ComposerDrafts {
  const stored = snapshot.legacyDrafts
  const storedPastes = snapshot.legacyPastes
  const edits = snapshot.queuedEdits
  const pending = snapshot.queuedDispatches
  return Object.fromEntries(
    Object.entries({
      ...Object.fromEntries(Object.keys({ ...edits, ...pending }).map((key) => [key, ''])),
      ...stored,
    })
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
      .map(([key, text]) => {
        const decoded = resolveComposerPastes(
          text, storedPastes[key] || [], key, true,
        )
        const promptId = pending[key] || edits[key]
        return [key, {
          text,
          pastes: decoded.pastes,
          ...(decoded.unresolvedPastes.length
            ? { unresolvedPastes: decoded.unresolvedPastes }
            : {}),
          ...(promptId ? {
            queuedEdit: { promptId, ...(pending[key] ? { dispatchPending: true } : {}) },
          } : {}),
        }]
      }),
  )
}

function writeQueuedEditOwners(storageKey: string, owners: Record<string, string>) {
  if (Object.keys(owners).length) {
    localStorage.setItem(storageKey, JSON.stringify(owners))
  } else {
    localStorage.removeItem(storageKey)
  }
}

/**
 * How much room a session's Knowledge panel takes. `expanded` covers the
 * conversation so a document can be read at full width without losing the
 * session it belongs to.
 */
const shortcutsStorageKey = 'agentic-remote:shortcuts'
const oraclePlacementStorageKey = 'agentic-remote:oracle-placement'
const closedPanelKey = 'agentic-remote:closed-side-panel'
type OraclePlacement = 'overlay' | 'docked'

function readOraclePlacement(): OraclePlacement {
  try {
    const stored = localStorage.getItem(oraclePlacementStorageKey)
    if (!stored || stored === 'overlay') return 'overlay'
    if (stored === 'docked') return 'docked'
    clearStored(oraclePlacementStorageKey)
    return 'overlay'
  } catch {
    return 'overlay'
  }
}

function bindingMatches(
  event: Pick<
    globalThis.KeyboardEvent,
    'code' | 'altKey' | 'shiftKey' | 'ctrlKey' | 'metaKey'
  >,
  wanted: ShortcutBinding,
): boolean {
  return (
    event.code === wanted.code &&
    event.altKey === wanted.alt &&
    event.shiftKey === wanted.shift &&
    event.ctrlKey === wanted.ctrl &&
    event.metaKey === wanted.meta
  )
}

/** Whether a binding is one the editor would have accepted. */
// Storage is not a trusted source: an older version of the app, a hand edit,
// or another tab can leave anything here. What comes back has to clear the
// same bar as something typed into the editor, or a rule the reader cannot
// break by hand is one they can break by reloading.
function usableBinding(value: unknown): value is ShortcutBinding {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  const candidate = value as Partial<ShortcutBinding>
  if (typeof candidate.code !== 'string' || !candidate.code) {
    return false
  }
  // Booleans, not merely things that look true. `alt: "no"` is a string, and
  // reading it through `Boolean` turned it into a shortcut nobody asked for.
  for (const flag of [
    candidate.alt,
    candidate.shift,
    candidate.ctrl,
    candidate.meta,
  ]) {
    if (flag !== undefined && typeof flag !== 'boolean') {
      return false
    }
  }
  if (!capturableCode(candidate.code)) {
    return false
  }
  // Held with nothing, it would fire while typing anywhere outside a text box.
  return Boolean(candidate.alt || candidate.ctrl || candidate.meta)
}

function readStoredShortcuts(): Partial<Record<ShortcutId, ShortcutBinding>> {
  const stored: unknown = readStoredOrder<unknown>(shortcutsStorageKey, {})
  // `null` parses happily out of storage and is an object to `typeof`, so
  // reading its entries threw before anything had rendered.
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
    return {}
  }
  const known = new Map(shortcutDefaults.map((entry) => [entry.id, entry]))
  const clean: Partial<Record<ShortcutId, ShortcutBinding>> = {}
  for (const [id, value] of Object.entries(stored)) {
    const shortcutId = id as ShortcutId
    if (
      !known.has(shortcutId) ||
      !usableBinding(value) ||
      !shortcutAcceptsBinding(shortcutId, value)
    ) {
      continue
    }
    clean[shortcutId] = binding(value.code, {
      alt: Boolean(value.alt),
      shift: Boolean(value.shift),
      ctrl: Boolean(value.ctrl),
      meta: Boolean(value.meta),
    })
  }
  // Two rows answering to the same keys means only the first is ever reached,
  // and the other can no longer be pressed at all. What matters is the set the
  // handler ends up with, defaults included -- checking the overrides against
  // each other left one free to collide with a default that had been fallen
  // back to, which is the same fault one step along.
  //
  // Dropping an override is always enough, because the defaults are unique
  // among themselves: with every override gone the set is sound, so removing
  // them until nothing collides terminates.
  for (;;) {
    const effective = shortcutDefaults.map((entry) => ({
      id: entry.id,
      binding: clean[entry.id] || entry.binding,
    }))
    const clash = effective.find((entry, index) =>
      effective.some(
        (other, otherIndex) =>
          otherIndex < index && sameBinding(other.binding, entry.binding),
      ),
    )
    // Whichever of the pair was chosen rather than inherited gives way; if
    // both were, it is the later one.
    const giving =
      clash && clean[clash.id]
        ? clash.id
        : effective.find(
            (entry) =>
              clash &&
              entry.id !== clash.id &&
              clean[entry.id] &&
              sameBinding(entry.binding, clash.binding),
          )?.id
    if (!clash || !giving) {
      break
    }
    delete clean[giving]
  }
  return clean
}

type KnowledgePanelMode = 'hidden' | 'docked' | 'expanded'
type VisibleKnowledgePanelMode = Exclude<KnowledgePanelMode, 'hidden'>

type LocationSelection = {
  selection?: string
  file?: string
  readLaterList?: boolean
}

/** Panel state when no session is selected, so roots stay browsable. */
const sessionlessKnowledgeKey = 'knowledge:no-session'

function readSelectionFromLocation(): LocationSelection {
  if (typeof window === 'undefined') {
    return {}
  }
  const parameters = new URLSearchParams(window.location.search)
  const computerId = parameters.get('computer')
  const sessionId = parameters.get('session')
  const selection = computerId && sessionId
    ? sessionKey({ computerId, id: sessionId })
    : undefined
  return {
    selection,
    file: selection ? parameters.get('file') || undefined : undefined,
    readLaterList: !selection && window.history.state?.readLaterList === true,
  }
}

function readSavedKnowledgeOpenMode(): VisibleKnowledgePanelMode | undefined {
  const stored = readStoredOrder<unknown>('agentic-remote:knowledge-open-mode', undefined)
  return stored === 'docked' || stored === 'expanded' ? stored : undefined
}

function readVisibleKnowledgeMode(): VisibleKnowledgePanelMode {
  return readSavedKnowledgeOpenMode() ?? 'docked'
}

function readKnowledgeMode(file?: string): KnowledgePanelMode {
  const stored = readStoredOrder<unknown>(
    'agentic-remote:knowledge-mode',
    'hidden',
  )
  if (stored === 'docked' || stored === 'expanded') {
    return stored
  }
  return file ? readVisibleKnowledgeMode() : 'hidden'
}

function knowledgeFolderForFile(path: string) {
  const separator = path.lastIndexOf('/')
  return separator < 0 ? knowledgeRootPath : path.slice(0, separator) || knowledgeRootPath
}

/**
 * Text editing owns its keystrokes. Alt+Arrow moves the caret by word in a
 * composer, so a shortcut must not take it away.
 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.isContentEditable ||
    ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase())
  )
}

/** Where a session's Knowledge panel was last reading. */
type KnowledgePosition = {
  rootId?: string
  rootPath?: string
  path?: string
  file?: string
}

const defaultStatusline: StatuslineSettings = {
  enabled: true,
  computer: true,
  provider: true,
  path: true,
  status: true,
  queue: true,
  backgroundTasks: true,
  sessionId: false,
  model: true,
  effort: true,
  contextTier: true,
  contextUsage: true,
  mode: true,
  permissions: true,
  update: true,
}

const timelineBottomThreshold = 48

const keyboardFocusGapMs = 200

/** Drops the side questions of the sessions `gone` names. */
function withoutSideQuestions(gone: (key: string) => boolean) {
  return (current: Record<string, SideThread>) => {
    const kept = Object.entries(current).filter(([key]) => !gone(key))
    return kept.length === Object.keys(current).length ? current : Object.fromEntries(kept)
  }
}

const sideQuestionWebCommand: SlashCommand = {
  name: 'ask',
  aliases: ['btw'],
  description: 'Ask a side question without sending it to the session',
  inputHint: '<question>',
  allowDuringAgentExecution: true,
}

const webCommands: SlashCommand[] = [
  {
    name: 'cwd',
    description: 'Change the session working directory',
    inputHint: '[path]',
    allowDuringAgentExecution: false,
  },
  {
    name: 'statusline',
    aliases: ['footer'],
    description: 'Configure the Agentic Remote status line',
    inputHint: '[on|off|show]',
    allowDuringAgentExecution: true,
  },
  {
    name: 'clear',
    description: 'Clear this session conversation and Copilot context',
    allowDuringAgentExecution: false,
  },
  {
    name: 'restart',
    description: 'Restart Copilot while preserving this conversation',
    allowDuringAgentExecution: false,
  },
  sideQuestionWebCommand,
  {
    name: 'oracle',
    description: 'Ask Oracle in Ask mode; this session and its work are left alone',
    inputHint: '<question>',
    allowDuringAgentExecution: true,
  },
  ...sessionResourceCommands,
]

function sortSessions(sessions: ManagedSession[]): ManagedSession[] {
  // Stored observations must not inherit the provenance of a pending HTTP
  // result when a later snapshot reconciliation reuses them.
  return sessions.map((entry) =>
    sessionResponseStartedAt(entry) === undefined ? entry : { ...entry },
  ).sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt),
  )
}

function upsertSessionSnapshot(
  sessions: ManagedSession[],
  session: ManagedSession,
  lastEventAt = 0,
): ManagedSession[] {
  const key = sessionKey(session)
  const existing = sessions.find((entry) => sessionKey(entry) === key)
  if (
    existing &&
    existing.revision !== undefined &&
    session.revision !== undefined &&
    existing.revision > session.revision
  ) {
    return sessions
  }
  const projected = projectSessionResponse(session, existing, lastEventAt)
  return sortSessions([
    // A window keeps the earlier rows already held that line up with it.
    mergeTranscriptWindow(existing, projected),
    ...sessions.filter((entry) => sessionKey(entry) !== key),
  ])
}

function upsertComputer(
  computers: ComputerSummary[],
  computer: ComputerSummary,
): ComputerSummary[] {
  return [
    computer,
    ...computers.filter((entry) => entry.id !== computer.id),
  ].sort((left, right) => Number(right.isLocal) - Number(left.isLocal))
}

function supportsBackgroundTasks(
  computer: ComputerSummary | undefined,
  provider: AgentProvider | undefined,
): boolean {
  if (provider === 'claude' || !computer) {
    return false
  }
  const capability = computer.providers?.find(
    (candidate) => candidate.id === (provider || 'copilot'),
  )
  return capability?.supportsBackgroundTasks === true
}

interface SessionResourcesView {
  id: number
  ownerKey: string
  signature: string
  computerId: string
  provider: AgentProvider
  lifetime: number
  registrationId?: string
  tab: SessionResourceTab
  filter: string
}

function SessionResourcesDialog({
  view,
  session,
  lifetime,
  registrationId,
  online,
  supported,
  onClose,
}: {
  view?: SessionResourcesView
  session?: ManagedSession
  lifetime: number
  registrationId?: string
  online: boolean
  supported: boolean
  onClose: () => void
}) {
  const sameOwner = Boolean(view && session &&
    view.ownerKey === sessionKey(session) &&
    view.signature === sessionResourceOwner(session) &&
    view.provider === (session.provider || 'copilot') &&
    view.lifetime === lifetime && view.registrationId === registrationId)
  useEffect(() => {
    if (view && !sameOwner) onClose()
  }, [view, sameOwner, onClose])
  if (!view || !session || !sameOwner) return null
  return (
    <DialogFrame
      className="session-resources-dialog"
      eyebrow={session.title}
      key={view.id}
      onClose={onClose}
      title="Skills and MCP servers"
    >
      <SessionResources
        initialFilter={view.filter}
        initialTab={view.tab}
        key={view.id}
        online={online}
        session={session}
        supported={supported}
      />
    </DialogFrame>
  )
}

function workspaceAbsolutePath(cwd: string, relativePath: string): string {
  if (relativePath === '.') {
    return cwd
  }
  return `${cwd === '/' ? '' : cwd.replace(/\/+$/, '')}/${relativePath}`
}

function workspaceFilePrompt(root: string, path: string, ask: boolean): string {
  const absolutePath = workspaceAbsolutePath(root, path)
  return ask
    ? `Please review \`${absolutePath}\` and help me with it.`
    : `File: \`${absolutePath}\``
}

function ChangeDirectoryDialog({
  onChanged,
  onClose,
  session,
}: {
  onChanged: (session: ManagedSession) => void
  onClose: () => void
  session: ManagedSession
}) {
  const [listing, setListing] = useState<WorkspaceListing>()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const directoryRequest = useRef(0)

  useEffect(() => {
    let active = true
    const request = ++directoryRequest.current
    setLoading(true)
    setError(undefined)
    void listWorkspace(session.computerId, session.id, '.')
      .then((nextListing) => {
        if (active && request === directoryRequest.current) {
          setListing(nextListing)
        }
      })
      .catch((caught: unknown) => {
        if (active && request === directoryRequest.current) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
      .finally(() => {
        if (active && request === directoryRequest.current) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [session.computerId, session.id])

  async function browseDirectory(path: string) {
    const request = ++directoryRequest.current
    setLoading(true)
    setError(undefined)
    try {
      const nextListing = await listWorkspace(
        session.computerId,
        session.id,
        path,
      )
      if (request === directoryRequest.current) {
        setListing(nextListing)
      }
    } catch (caught) {
      if (request === directoryRequest.current) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      if (request === directoryRequest.current) {
        setLoading(false)
      }
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!listing) {
      return
    }
    const nextCwd = workspaceAbsolutePath(session.cwd, listing.path)
    if (/[\r\n]/.test(nextCwd)) {
      setError('Folder paths cannot contain line breaks')
      return
    }
    setSubmitting(true)
    setError(undefined)
    try {
      onChanged(
        await executeCommand(session.computerId, session.id, {
          command: `/cwd ${nextCwd}`,
          enqueue: false,
        }),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setSubmitting(false)
    }
  }

  const directories =
    listing?.entries.filter((entry) => entry.kind === 'directory') || []
  const selectedPath = workspaceAbsolutePath(
    session.cwd,
    listing?.path || '.',
  )

  return (
    <DialogFrame
      eyebrow={`${session.computerName} · ${shortPath(session.cwd)}`}
      onClose={onClose}
      title="Change working directory"
    >
      <form onSubmit={submit}>
        <div className="folder-picker">
          <div className="folder-picker__toolbar">
            <button
              aria-label="Parent folder"
              className="icon-button"
              disabled={!listing?.parent || loading}
              onClick={() => void browseDirectory(listing?.parent || '.')}
              type="button"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="folder-picker__path">
              <Folder size={15} />
              <strong>{shortPath(selectedPath)}</strong>
            </div>
          </div>
          <div
            aria-label="Folders"
            className="folder-picker__list"
            role="listbox"
          >
            {loading ? (
              <p>Loading folders…</p>
            ) : directories.length ? (
              directories.map((directory) => (
                <button
                  key={directory.path}
                  onClick={() => void browseDirectory(directory.path)}
                  role="option"
                  type="button"
                >
                  <FolderOpen size={17} />
                  <span>{directory.name}</span>
                  <ChevronLeft
                    className="folder-picker__chevron"
                    size={15}
                  />
                </button>
              ))
            ) : (
              <p>No subfolders here.</p>
            )}
          </div>
          <p className="folder-picker__hint">
            Copilot will continue in <strong>{shortPath(selectedPath)}</strong>.
          </p>
        </div>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          className="primary-button dialog__submit"
          disabled={loading || !listing || submitting}
          type="submit"
        >
          {submitting ? 'Changing…' : 'Change directory'}
        </button>
      </form>
    </DialogFrame>
  )
}

/**
 * One transcript row. Each parses its own Markdown, so a memo keeps a new
 * message from re-parsing every earlier one: the content is immutable once
 * written, and only a streaming row changes.
 */
function sameMessage(left: ChatMessage, right: ChatMessage): boolean {
  return (
    left.id === right.id &&
    left.role === right.role &&
    left.content === right.content &&
    left.createdAt === right.createdAt &&
    left.streaming === right.streaming
  )
}

const TranscriptMessage = memo(function TranscriptMessage({
  message,
  provider,
  uiV2,
}: {
  message: ChatMessage
  provider?: AgentProvider
  uiV2: boolean
}) {
  const compactPrompt = uiV2 && message.role === 'user'
  const from = message.role === 'user' ? parseSessionMessage(message.content) : undefined
  const content = from?.text ?? message.content
  const body = content ? (
    <ReactMarkdown
      components={compactPrompt ? conversationPromptMarkdownComponents : mermaidComponents}
      remarkPlugins={compactPrompt ? conversationPromptMarkdownPlugins : [remarkGfm, remarkSafeBreaks]}
    >
      {content}
    </ReactMarkdown>
  ) : uiV2 ? null : (
    <span className="typing-indicator">
      <i />
      <i />
      <i />
    </span>
  )
  return (
    <article className={`message message--${message.role}`} key={message.id}>
      <div className={compactPrompt ? 'message__metadata message__metadata--compact' : 'message__metadata'}>
        {uiV2 ? (
          <ConversationByline from={from} role={message.role} provider={provider} />
        ) : (
          <span className="message__label">
            {message.role === 'user'
              ? from ? <SessionMessageFrom from={from} /> : 'You'
              : message.role === 'notice'
                ? 'Command'
                : 'Agent'}
          </span>
        )}
        <MessageTime value={message.createdAt} />
        {uiV2 && message.role === 'assistant' && message.streaming ? <ConversationResponding /> : null}
      </div>
      {message.role === 'user' ? (
        <SentMessageContent className="message__content" content={content} compact={compactPrompt}>
          {body}
        </SentMessageContent>
      ) : (
        <div className="message__content">{body}</div>
      )}
    </article>
  )
}, (previous, next) => previous.uiV2 === next.uiV2 && previous.provider === next.provider &&
  sameMessage(previous.message, next.message))

/**
 * A message the terminal took that Copilot has not logged yet. Typed while it
 * is mid-response, Copilot holds it as pending and logs it only when the turn
 * reaches it, so it is shown here, sent, until the transcript has it.
 */
const PendingEchoMessage = memo(function PendingEchoMessage({ content: sent, uiV2 }: { content: string; uiV2: boolean }) {
  const from = parseSessionMessage(sent)
  const content = from?.text ?? sent
  return (
    <article
      aria-label={`${from ? 'The' : 'Your'} message was sent to the terminal and is waiting for the agent`}
      className="message message--user message--pending"
    >
      <div className={uiV2 ? 'message__metadata message__metadata--compact' : 'message__metadata'}>
        {uiV2 ? <ConversationByline from={from} role="user" />
          : <span className="message__label">{from ? <SessionMessageFrom from={from} /> : 'You'}</span>}
        <span
          className="message__pending"
          title="Sent to the terminal. Copilot takes it in when the current step finishes."
        >
          Pending in terminal
        </span>
      </div>
      <SentMessageContent className={uiV2 ? 'message__content' : 'message__content message__content--plain'}
        content={content} compact={uiV2}>
        {uiV2 ? (
          <ReactMarkdown components={conversationPromptMarkdownComponents} remarkPlugins={conversationPromptMarkdownPlugins}>
            {content}
          </ReactMarkdown>
        ) : content}
      </SentMessageContent>
    </article>
  )
})

/**
 * The transcript is the largest thing on screen and does not change while the
 * composer is typed into, so it is kept out of that render. Rebuilding a few
 * thousand rows for every keystroke is what made typing lag.
 */
/**
 * How much history is rendered at once. Everything older is kept in memory and
 * revealed on request, so a long session does not pay for its whole past on
 * every switch.
 */
const RENDERED_HISTORY = 250

/**
 * The tool rows the reader has opened in a session: true while open, false
 * once closed again where the window had moved past it, which keeps it where
 * the reader left it instead of vanishing before it is brought back into view.
 */
type ActivityRowStates = Readonly<Record<string, boolean>>

/** The rows without the closed ones kept in place, in one session or all. */
function releaseClosedActivityRows(
  sessions: Record<string, ActivityRowStates>,
  only?: string,
): Record<string, ActivityRowStates> {
  let released = sessions
  for (const [key, rows] of Object.entries(sessions)) {
    if (
      (only !== undefined && key !== only) ||
      Object.values(rows).every((open) => open)
    ) {
      continue
    }
    if (released === sessions) {
      released = { ...sessions }
    }
    released[key] = Object.fromEntries(
      Object.entries(rows).filter(([, open]) => open),
    )
  }
  return released
}

/** Release the pin, not the choice to close a fold around an open call. */
function releasePinnedActivityFolds(
  sessions: Record<string, ActivityFoldStates>,
): Record<string, ActivityFoldStates> {
  let released = sessions
  for (const [key, folds] of Object.entries(sessions)) {
    if (!Object.values(folds).includes('closed-pinned')) continue
    if (released === sessions) released = { ...sessions }
    released[key] = Object.fromEntries(
      Object.entries(folds).map(([id, state]) => [id, state === 'closed-pinned' ? 'closed' : state]),
    )
  }
  return released
}

const ConversationMessages = memo(function ConversationMessages({
  messages: allMessages,
  messagesStart = 0,
  carriedMessages,
  pendingEchoes,
  currentToolId,
  showAll,
  onShowAll,
  loadingEarlier = false,
  earlierFailed = false,
  onLoadEarlier,
  computerId,
  sessionId,
  activityRows,
  onToggleActivity,
  activityFolds,
  onToggleActivityFold,
  provider,
  uiV2,
}: {
  // The transcript held, which starts `messagesStart` rows into the whole one.
  messages: ChatMessage[]
  messagesStart?: number
  // Rows from before the held ones that are still drawn, as the hub carried them.
  carriedMessages?: ChatMessage[]
  pendingEchoes: PendingEcho[]
  currentToolId?: string
  // Held by the conversation rather than here. A snapshot refresh installs
  // session summaries, which carry no messages on purpose, so this component
  // is unmounted and mounted again around every reconnect and every return to
  // the tab. State of its own would not survive that, and a transcript the
  // reader had opened would close under them.
  showAll: boolean
  onShowAll: () => void
  // Earlier messages not held yet are read a page at a time.
  loadingEarlier?: boolean
  earlierFailed?: boolean
  onLoadEarlier?: () => void
  computerId: string
  sessionId: string
  // The tool rows the reader has opened, held by the conversation for the
  // same reason as `showAll`.
  activityRows?: ActivityRowStates
  // Whether the row came along past the cut, so a closed one can be kept.
  onToggleActivity: (messageId: string, pastWindow: boolean) => void
  // The folds the reader has opened or closed, held by the conversation for
  // the same reason as `showAll`.
  activityFolds?: ActivityFoldStates
  onToggleActivityFold: (key: string, state: ActivityFoldState) => void
  provider?: AgentProvider
  uiV2: boolean
}) {
  const cut = showAll
    ? 0
    : Math.max(0, allMessages.length - RENDERED_HISTORY)
  const tail = cut ? allMessages.slice(cut) : allMessages
  // Some rows from before the cut have to come with it. An activity that is
  // still running is one: the separate activity indicator is suppressed while
  // one exists, so dropping the row leaves nothing on screen saying anything
  // is happening. One the reader has opened is another, or it vanishes from
  // under them, and so is one they closed again there, or it vanishes before
  // it can be brought back into view. The parent of a visible child is a
  // third, or the child is lifted out of the group it belongs to and read as
  // work of its own. Rows from before the held ones are looked for too, among
  // those the hub carried with them. A fold comes along whole whenever any of
  // its rows does, so it is never drawn in part, and so does one wholly
  // before the cut that the reader opened, or closed there, as a row is. How
  // rows nest and fold is worked out over everything held, in order, so a row
  // drawn without what stood between it and its neighbours still nests and
  // folds as it did beside them.
  const before = carriedMessages?.length
    ? [...carriedMessages, ...allMessages.slice(0, cut)]
    : cut ? allMessages.slice(0, cut) : []
  const layout = activityLayout(allMessages, { carried: carriedMessages, keys: activityFolds })
  const pastWindowFolds = new Set<string>()
  const carried: ChatMessage[] = []
  if (before.length > 0) {
    const earlier = new Set(before.map((message) => message.id))
    const inOrder = new Set(tail.map((message) => message.id))
    const drawn = new Set(inOrder)
    for (const message of before) {
      if (
        message.role === 'activity' &&
        (message.activityStatus === 'running' ||
          (activityRows !== undefined && Object.hasOwn(activityRows, message.id)))
      ) {
        drawn.add(message.id)
      }
    }
    for (let grew = true; grew;) {
      grew = false
      // Groups nest, so a row's parent comes with it, and that parent's own;
      // the set's walk takes in each parent as it is added.
      for (const id of drawn) {
        const parent = layout.parents.get(id)
        if (parent !== undefined && !drawn.has(parent)) {
          drawn.add(parent)
          grew = true
        }
      }
      for (const [key, ids] of layout.members) {
        if (!ids.some((id) => earlier.has(id))) continue
        const state = activityFolds?.[key]
        const kept = state === 'open' || state === 'closed-pinned'
        if (!kept && !ids.some((id) => drawn.has(id))) continue
        for (const id of ids) {
          if (drawn.has(id)) continue
          drawn.add(id)
          grew = true
        }
        if (kept && !ids.some((id) => inOrder.has(id))) pastWindowFolds.add(key)
      }
    }
    for (const message of before) {
      if (message.role === 'activity' && drawn.has(message.id)) carried.push(message)
    }
  }
  // The rows that came along as last drawn, read when one is toggled. One
  // toggle for every row keeps an unchanged row from drawing again.
  const carriedRef = useRef(carried)
  useLayoutEffect(() => {
    carriedRef.current = carried
  })
  // Folds the reader has not touched that are open only around a call they
  // have open, by each call inside, as last drawn, outermost first. Toggling
  // one of those calls keeps all of them open, so closing the call does not
  // fold it from under the reader.
  const heldOpenRef = useRef(new Map<string, string[]>())
  // A fold closed past the cut stays pinned until the reader leaves.
  const pastWindowFoldsRef = useRef(pastWindowFolds)
  const toggleFold = useCallback(
    (key: string, open: boolean) =>
      onToggleActivityFold(key, open ? 'open' : pastWindowFoldsRef.current.has(key) ? 'closed-pinned' : 'closed'),
    [onToggleActivityFold],
  )
  const toggleActivity = useCallback(
    (messageId: string) => {
      for (const fold of heldOpenRef.current.get(messageId) ?? []) {
        onToggleActivityFold(fold, 'open')
      }
      onToggleActivity(
        messageId,
        carriedRef.current.some((message) => message.id === messageId),
      )
    },
    [onToggleActivity, onToggleActivityFold],
  )
  // A line that had keyboard focus and is drawn anew in an update hands it to
  // what stands for its call now; whatever is not taken goes with the update.
  const focusHandoffRef = useRef<readonly string[] | undefined>(undefined)
  useLayoutEffect(() => {
    focusHandoffRef.current = undefined
  })
  // Earlier rows go in above the reader, who stays on what they were reading:
  // the row they had at the top keeps its place on screen, however long the
  // rows above it turn out to be and however late a page arrives.
  const stackRef = useRef<HTMLDivElement>(null)
  const anchorIndexRef = useRef<number | undefined>(undefined)
  const anchorRunKeyRef = useRef<string | undefined>(undefined)
  // The first row drawn in order, and where each drawn row stands among what
  // is drawn: a row may come to stand in a fold once earlier rows go in.
  const anchorIdRef = useRef<string | undefined>(undefined)
  const drawnAtRef = useRef<ReadonlyMap<string, number>>(new Map())
  const scrollAnchorRef = useRef<{
    element: Element
    messageId?: string
    top: number
    start: number
    expanded: boolean
    loaded: boolean
    release: () => void
  } | undefined>(undefined)
  const releaseScrollAnchor = () => {
    scrollAnchorRef.current?.release()
    scrollAnchorRef.current = undefined
  }
  useEffect(() => releaseScrollAnchor, [])
  const revealsHeld = cut > 0
  const showEarlier = () => {
    const timeline = stackRef.current?.closest('.timeline')
    const index = anchorIndexRef.current
    const element = index === undefined ? undefined : stackRef.current?.children[index]
    releaseScrollAnchor()
    if (timeline && element) {
      const viewTop = () => element.getBoundingClientRect().top - timeline.getBoundingClientRect().top
      const remembered = {
        element, messageId: anchorIdRef.current, top: viewTop(), start: messagesStart, expanded: showAll, loaded: false,
        release: () => timeline.removeEventListener('scroll', follow),
      }
      // The reader may scroll while a page loads; their place then is the one kept.
      const follow = () => { if (element.isConnected) remembered.top = viewTop() }
      timeline.addEventListener('scroll', follow, { passive: true })
      scrollAnchorRef.current = remembered
    }
    if (revealsHeld) {
      onShowAll()
      return
    }
    const key = anchorRunKeyRef.current
    if (key && !(activityFolds && Object.hasOwn(activityFolds, key))) {
      onToggleActivityFold(key, 'anchored')
    }
    onLoadEarlier?.()
  }
  // Everything from the start of the transcript up to the rows drawn in order,
  // less the ones that came along with them.
  const hidden = messagesStart + cut - carried.length
  const messages = carried.length ? [...carried, ...tail] : tail
  // Calls in a row fold into one line, and so do the calls inside an agent or
  // a skill, under its row. Runs are found over the whole held transcript, so
  // a row carried from before the cut folds only with the calls it ran beside.
  const items = transcriptItems(messages, layout)
  const heldOpen = new Map<string, string[]>()
  const activityRow = (message: ChatMessage, key?: string): ReactNode => (
    <ActivityRow
      computerId={computerId}
      current={message.id === currentToolId}
      expanded={activityRows?.[message.id] === true}
      key={key}
      message={message}
      onToggle={toggleActivity}
      sessionId={sessionId}
      uiV2={uiV2}
    />
  )
  const activityFold = (
    key: string,
    nodes: readonly ActivityNode[],
    label: string,
    nested: boolean,
  ): ReactNode => {
    const summary = summarizeActivity(nodes)
    const open = activityFoldOpen(key, summary.ids, activityFolds, activityRows)
    const state = activityFolds?.[key]
    if (open && (state === undefined || state === 'anchored')) {
      for (const id of summary.ids) heldOpen.set(id, [...(heldOpen.get(id) ?? []), key])
    }
    return (
      <ActivityFold
        current={!open && currentToolId !== undefined && summary.ids.includes(currentToolId)}
        foldKey={key}
        key={key}
        label={label}
        nested={nested}
        onToggle={toggleFold}
        open={open}
        summary={summary}
        uiV2={uiV2}
      >
        {/* Folded calls are not drawn at all, however many there are. */}
        {open ? nodes.map((node) => renderActivity(node)) : null}
      </ActivityFold>
    )
  }
  const renderActivity = (node: ActivityNode): ReactNode => {
    const { message, children } = node
    if (children.length === 0) {
      return activityRow(message, message.id)
    }
    const kind = activityKindFromMessage(message)
    const groupLabel =
      kind === 'skill' ? 'Skill' : kind === 'agent' ? 'Agent' : 'Activity'
    const name = activityPresentation(message).name
    return (
      <div
        aria-label={`${groupLabel} ${name} activity group`}
        className="activity-group"
        key={message.id}
      >
        {activityRow(message)}
        <div className="activity-group__children">
          {activityFold(message.id, children, `Activity in ${name}`, true)}
        </div>
      </div>
    )
  }
  const rendered: ReactNode[] = []
  const earlier = hidden > 0 || loadingEarlier
  if (earlier) {
    rendered.push(
      <button
        aria-busy={loadingEarlier || undefined}
        className="transcript-earlier"
        disabled={loadingEarlier}
        key="show-earlier"
        onClick={showEarlier}
        type="button"
      >
        {loadingEarlier
          ? 'Loading earlier messages…'
          : earlierFailed && cut === 0
            ? 'Earlier messages did not load. Try again'
            : `Show ${hidden} earlier message${hidden === 1 ? '' : 's'}`}
      </button>,
    )
  }
  // What holds the first row drawn in order, rather than one carried along,
  // a fold that started before it included: it is where the reader is when
  // earlier rows go in above it.
  const anchorItem = carried.length < messages.length ? itemCovering(items, carried.length) : undefined
  let anchor: number | undefined
  let anchorRunKey: string | undefined
  const drawnAt = new Map<string, number>()
  const standsAt = (node: ActivityNode, at: number) => {
    drawnAt.set(node.message.id, at)
    for (const child of node.children) standsAt(child, at)
  }
  for (const [position, item] of items.entries()) {
    if (position === anchorItem) anchor = rendered.length
    if (item.kind === 'message') {
      drawnAt.set(item.message.id, rendered.length)
      rendered.push(
        <TranscriptMessage key={item.message.id} message={item.message} provider={provider} uiV2={uiV2} />,
      )
    } else if (item.kind === 'call') {
      standsAt(item.node, rendered.length)
      rendered.push(renderActivity(item.node))
    } else {
      for (const node of item.nodes) standsAt(node, rendered.length)
      rendered.push(activityFold(item.key, item.nodes, 'Activity', false))
      // A run starting where the held messages do grows as earlier ones are
      // read; keep its key, and so its place, without changing its disclosure.
      if (position === anchorItem && layout.members.get(item.key)?.[0] === allMessages[0]?.id) {
        anchorRunKey = item.key
      }
    }
  }
  for (const echo of pendingEchoes) {
    rendered.push(
      <PendingEchoMessage content={echo.content} key={echo.id} uiV2={uiV2} />,
    )
  }
  const anchorId = carried.length < messages.length ? messages[carried.length]!.id : undefined
  useLayoutEffect(() => {
    anchorIndexRef.current = anchor
    anchorRunKeyRef.current = anchorRunKey
    anchorIdRef.current = anchorId
    drawnAtRef.current = drawnAt
    heldOpenRef.current = heldOpen
    pastWindowFoldsRef.current = pastWindowFolds
  })
  // Once earlier rows are in, the row the reader was at goes back to where it
  // stood on screen, or what stands for it now if it was drawn anew, as a
  // call earlier calls fold into a run with is.
  useLayoutEffect(() => {
    const remembered = scrollAnchorRef.current
    if (!remembered) return
    const timeline = stackRef.current?.closest('.timeline')
    const at = remembered.messageId === undefined ? undefined : drawnAtRef.current.get(remembered.messageId)
    const element = remembered.element.isConnected
      ? remembered.element
      : at === undefined ? undefined : stackRef.current?.children[at]
    if (!timeline || !element) {
      releaseScrollAnchor()
      return
    }
    if (messagesStart !== remembered.start || showAll !== remembered.expanded) {
      const top = element.getBoundingClientRect().top - timeline.getBoundingClientRect().top
      timeline.scrollTop += top - remembered.top
      releaseScrollAnchor()
    } else if (loadingEarlier) {
      remembered.loaded = true
    } else if (remembered.loaded) {
      // The page did not land: nothing moved.
      releaseScrollAnchor()
    }
  })
  return (
    <ActivityFocusHandoff.Provider value={focusHandoffRef}>
      <div className="message-stack" ref={stackRef}>{rendered}</div>
    </ActivityFocusHandoff.Provider>
  )
})

function EmptyConversation({ onCreate, onKnowledge }: {
  onCreate: () => void
  onKnowledge: (event: ReactMouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">
        <MessageSquare size={26} />
      </span>
      <span className="empty-state__eyebrow">A workspace, wherever you are</span>
      <h2>Your agents. Your knowledge.</h2>
      <p>
        Start an agent on a trusted computer, or pick up your notes.
        Keep the conversation and its context side by side.
      </p>
      <div className="empty-state__actions">
        <button className="primary-button" onClick={onCreate} type="button">
          <Plus size={17} />
          New session
        </button>
        <button className="secondary-button" onClick={onKnowledge} type="button">
          <BookOpen size={17} />
          Open Knowledge
        </button>
      </div>
      <small>Copilot or Claude Agent. Files stay on their owning computer.</small>
    </div>
  )
}

function StatuslineDialog({
  open,
  settings,
  settingsNotice,
  onChange,
  onClose,
  onDismissSettingsNotice,
}: {
  open: boolean
  settings: StatuslineSettings
  settingsNotice?: string
  onChange: (settings: StatuslineSettings) => void
  onClose: () => void
  onDismissSettingsNotice: () => void
}) {
  if (!open) {
    return null
  }
  return (
    <DialogFrame
      className="statusline-dialog"
      eyebrow="Display"
      onClose={onClose}
      title="Status line"
    >
      {settingsNotice ? (
        <SettingsNotice className="app-settings-dialog__notice" message={settingsNotice}
          onDismiss={onDismissSettingsNotice} />
      ) : null}
      <StatuslineControls onChange={onChange} settings={settings} />
    </DialogFrame>
  )
}

function RenameSessionDialog({
  open,
  session,
  onClose,
  onRenamed,
}: {
  open: boolean
  session?: ManagedSession
  onClose: () => void
  onRenamed: (session: ManagedSession) => void
}) {
  if (!open || !session) {
    return null
  }
  return (
    <RenameSessionForm
      key={sessionKey(session)}
      onClose={onClose}
      onRenamed={onRenamed}
      session={session}
    />
  )
}

function RenameSessionForm({
  session,
  onClose,
  onRenamed,
}: {
  session: ManagedSession
  onClose: () => void
  onRenamed: (session: ManagedSession) => void
}) {
  const [title, setTitle] = useState(session.title)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(undefined)
    try {
      onRenamed(
        await renameSession(session.computerId, session.id, {
          title: title.trim(),
        }),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DialogFrame eyebrow="Session" onClose={onClose} title="Rename session">
      <form onSubmit={submit}>
        <label className="field">
          <span>Session name</span>
          <input
            autoFocus
            className="dialog-input"
            maxLength={100}
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          className="primary-button dialog__submit"
          disabled={submitting || !title.trim()}
          type="submit"
        >
          {submitting ? 'Renaming…' : 'Rename session'}
        </button>
      </form>
    </DialogFrame>
  )
}

function PdfViewer({ file }: { file: WorkspaceFile }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!file.base64) {
      return
    }
    let active = true
    let cancelRender: (() => void) | undefined
    let destroyDocument: (() => Promise<void>) | undefined
    setError(undefined)
    const data = Uint8Array.from(atob(file.base64), (character) =>
      character.charCodeAt(0),
    )
    void import('pdfjs-dist')
      .then(async (pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString()
        const loadingTask = pdfjs.getDocument({ data })
        destroyDocument = () => loadingTask.destroy()
        const document = await loadingTask.promise
        if (!active) return
        setPageCount(document.numPages)
        const pdfPage = await document.getPage(page)
        if (!active || !canvasRef.current) return
        const viewport = pdfPage.getViewport({ scale: 1.25 })
        const canvas = canvasRef.current
        const context = canvas.getContext('2d')
        if (!context) {
          throw new Error('Canvas rendering is not available')
        }
        canvas.width = viewport.width
        canvas.height = viewport.height
        const renderTask = pdfPage.render({
          canvas,
          canvasContext: context,
          viewport,
        })
        cancelRender = () => renderTask.cancel()
        await renderTask.promise
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
    return () => {
      active = false
      cancelRender?.()
      void destroyDocument?.()
    }
  }, [file.base64, page])

  useEffect(() => {
    setPage(1)
  }, [file.path])

  return (
    <div className="pdf-viewer">
      {error ? <p className="form-error">{error}</p> : null}
      <canvas ref={canvasRef} />
      {pageCount > 1 ? (
        <div className="pdf-viewer__controls">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {pageCount}
          </span>
          <button
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  )
}

function AddKnowledgeRootDialog({
  computers,
  initialComputerId,
  initialPath,
  onClose,
  onCreate,
}: {
  computers: ComputerSummary[]
  initialComputerId?: string
  initialPath?: string
  onClose: () => void
  onCreate: (computerId: string, path: string) => Promise<void>
}) {
  const online = computers.filter((computer) => computer.online)
  const startingComputerId =
    online.find((computer) => computer.id === initialComputerId)?.id ||
    online[0]?.id ||
    ''
  const [computerId, setComputerId] = useState(startingComputerId)
  const [computerSelectionRevision, setComputerSelectionRevision] = useState(0)
  const [startingLocation] = useState({
    computerId: startingComputerId,
    path:
      startingComputerId === initialComputerId && initialPath
        ? initialPath
        : '~',
  })
  const [listing, setListing] = useState<DirectoryListing>()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const directoryRequest = useRef(0)

  async function browse(path: string) {
    if (!computerId) {
      return
    }
    const request = ++directoryRequest.current
    setLoading(true)
    setError(undefined)
    try {
      const next = await listDirectories(computerId, path, 'all')
      if (request === directoryRequest.current) {
        setListing(next)
      }
    } catch (caught) {
      if (request === directoryRequest.current) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      if (request === directoryRequest.current) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    let active = true
    const request = ++directoryRequest.current
    const path =
      computerSelectionRevision === 0 &&
      startingLocation.computerId === computerId
        ? startingLocation.path
        : '~'
    setLoading(true)
    setListing(undefined)
    setError(undefined)
    void listDirectories(computerId, path, 'all')
      .catch(async (caught: unknown) => {
        if (
          path === '~' ||
          !active ||
          request !== directoryRequest.current
        ) {
          throw caught
        }
        const fallback = await listDirectories(computerId, '~', 'all')
        if (active && request === directoryRequest.current) {
          const reason =
            caught instanceof Error ? caught.message : String(caught)
          setError(
            `Could not open ${path}: ${reason}. Showing the home folder instead.`,
          )
        }
        return fallback
      })
      .then((next) => {
        if (active && request === directoryRequest.current) {
          setListing(next)
        }
      })
      .catch((caught: unknown) => {
        if (active && request === directoryRequest.current) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
      .finally(() => {
        if (active && request === directoryRequest.current) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [computerId, computerSelectionRevision, startingLocation])

  return (
    <DialogFrame
      className="add-root-dialog"
      eyebrow="Any folder on the computer"
      onClose={onClose}
      title="Add knowledge root"
    >
      <label className="dialog-field">
        <span>Computer</span>
        <select
          className="dialog-select"
          onChange={(event) => {
            directoryRequest.current += 1
            setComputerSelectionRevision((current) => current + 1)
            setComputerId(event.target.value)
            setListing(undefined)
            setLoading(true)
            setError(undefined)
          }}
          value={computerId}
        >
          {online.map((computer) => (
            <option key={computer.id} value={computer.id}>
              {computer.name}
            </option>
          ))}
        </select>
      </label>
      <p className="dialog-message">{listing?.path || 'Loading…'}</p>
      <div className="add-root-dialog__list">
        {listing?.parent !== undefined ? (
          <button
            className="workspace-entry"
            disabled={loading}
            onClick={() => void browse(listing.parent || '~')}
            type="button"
          >
            <ArrowUp size={15} />
            <span>
              <strong>Parent folder</strong>
            </span>
          </button>
        ) : null}
        {listing?.directories.map((directory) => (
          <button
            className="workspace-entry"
            disabled={loading}
            key={directory.path}
            onClick={() => void browse(directory.path)}
            type="button"
          >
            <FolderOpen size={15} />
            <span>
              <strong>{directory.name}</strong>
            </span>
          </button>
        ))}
      </div>
      {error ? <p className="dialog-error">{error}</p> : null}
      <div className="dialog-actions">
        <button className="secondary-button" onClick={onClose} type="button">
          Cancel
        </button>
        <button
          className="primary-button"
          disabled={!listing || submitting || loading}
          onClick={() => {
            if (!listing) {
              return
            }
            setSubmitting(true)
            setError(undefined)
            void onCreate(computerId, listing.path)
              .catch((caught: unknown) =>
                setError(
                  caught instanceof Error ? caught.message : String(caught),
                ),
              )
              .finally(() => setSubmitting(false))
          }}
          type="button"
        >
          {submitting ? 'Adding…' : 'Add this folder'}
        </button>
      </div>
    </DialogFrame>
  )
}

function WorkspaceImage({ file }: { file: WorkspaceFile }) {
  if (!file.base64) {
    return <p className="workspace-preview__empty">This image cannot be shown.</p>
  }
  return (
    <img
      alt={file.name}
      className="workspace-image"
      src={`data:${file.mimeType};base64,${file.base64}`}
    />
  )
}

type MarkdownImageLoader = (path: string) => Promise<WorkspaceFile>

/**
 * Markdown images live beside their document, so a relative source has to be
 * resolved against it and fetched through the owning computer. The bytes are
 * rendered as a data URL: there is no same-origin asset URL to navigate to,
 * which keeps a scripted SVG inert.
 */
function MarkdownImage({
  alt,
  documentPath,
  load,
  src,
  title,
}: {
  alt?: string
  documentPath: string
  load: MarkdownImageLoader
  src?: string
  title?: string
}) {
  // The loaded target is stored alongside the result so a changed source is
  // simply stale rather than needing a synchronous reset.
  const [loaded, setLoaded] = useState<{
    target: string
    source?: string
  }>()
  const target = src && !isExternalSource(src)
    ? resolveDocumentPath(documentPath, src)
    : undefined

  useEffect(() => {
    if (!target) {
      return
    }
    let active = true
    void load(target)
      .then((file) => {
        if (active) {
          setLoaded({
            target,
            source: file.base64
              ? `data:${file.mimeType};base64,${file.base64}`
              : undefined,
          })
        }
      })
      .catch(() => {
        if (active) {
          setLoaded({ target })
        }
      })
    return () => {
      active = false
    }
  }, [load, target])

  const current = loaded?.target === target ? loaded : undefined
  const failed = current !== undefined && current.source === undefined
  const source = current?.source

  if (src && isExternalSource(src)) {
    return <img alt={alt || ''} loading="lazy" src={src} title={title} />
  }
  if (!target || failed) {
    // Degrade to the alt text instead of a broken image.
    return <span className="markdown-image markdown-image--missing">{alt || src}</span>
  }
  if (!source) {
    return <span className="markdown-image markdown-image--loading">{alt || 'Loading image…'}</span>
  }
  return <img alt={alt || ''} loading="lazy" src={source} title={title} />
}

function markdownComponentsFor(
  documentPath: string,
  load: MarkdownImageLoader,
) {
  return {
    ...mermaidComponents,
    // A long fence is drawn in pieces; its copy waits until it is all drawn.
    pre: drawnInParts(function DocumentFence({
      children,
      drawing,
      node: _node,
      ...rest
    }: { children?: ReactNode; drawing?: boolean; node?: unknown }) {
      const mermaid = mermaidFencedSource(children)
      if (mermaid !== undefined) return <MermaidDiagram source={mermaid} />
      const fence = codeFenceProps(children)
      if (!fence) return <pre {...rest}>{children}</pre>
      return (
        <MarkdownCodeBlock
          drawing={drawing}
          language={fence.className?.match(/\blanguage-([^\s]+)/)?.[1]}
          source={fencedSource(fence.children)}
        >
          <pre {...rest}>{children}</pre>
        </MarkdownCodeBlock>
      )
    }),
    img({ alt, src, title }: { alt?: string; src?: unknown; title?: string }) {
      return (
        <MarkdownImage
          alt={alt}
          documentPath={documentPath}
          load={load}
          src={typeof src === 'string' ? src : undefined}
          title={title}
        />
      )
    },
  }
}

/** Children as a flat list, arrays and fragments opened: a long fence arrives in fragments, a piece each. */
function flatChildren(children: ReactNode): ReactNode[] {
  if (Array.isArray(children)) return children.flatMap((child) => flatChildren(child as ReactNode))
  if (isValidElement<{ children?: ReactNode }>(children) && children.type === Fragment) {
    return flatChildren(children.props.children)
  }
  return [children]
}

/** Reads the text of a fenced block, which arrives as its children. */
function fencedSource(children: ReactNode): string {
  return flatChildren(children).map((child) => (typeof child === 'string' ? child : '')).join('')
}

const mermaidComponents = {
  a: MarkdownLink,
  // Replacing the fenced block at the `pre` level, not the `code` level: an
  // override on `code` leaves React Markdown's own `<pre>` around the result,
  // which boxes the diagram in a code block and doubles the one the source
  // fallback draws for itself.
  pre({
    children,
    node: _node,
    ...rest
  }: {
    children?: ReactNode
    node?: unknown
  }) {
    const source = mermaidFencedSource(children)
    if (source === undefined) {
      return <pre {...rest}>{children}</pre>
    }
    return <MermaidDiagram source={source} />
  },
  code: drawnInParts(function MarkdownCode({
    children,
    className,
    // React Markdown hands every custom component its own syntax tree node,
    // and a document still being drawn says so; neither is a DOM attribute.
    node: _node,
    drawing: _drawing,
    ...rest
  }: {
    children?: ReactNode
    className?: string
    node?: unknown
    drawing?: boolean
  }) {
    return (
      <code className={className} {...rest}>
        {children}
      </code>
    )
  }),
}

const conversationPromptMarkdownComponents = { ...mermaidComponents, p: ConversationAttachmentParagraph }
const conversationPromptMarkdownPlugins = [remarkGfm, remarkConversationAttachmentLines, remarkSafeBreaks]

/** The text of a fenced mermaid block, or nothing if that is not what it is. */
function codeFenceProps(children: ReactNode) {
  const fence = flatChildren(children).find((child) => isValidElement(child))
  return isValidElement<{ className?: string; children?: ReactNode }>(fence)
    ? fence.props
    : undefined
}

function mermaidFencedSource(children: ReactNode): string | undefined {
  const props = codeFenceProps(children)
  if (!props) return undefined
  if (!/\blanguage-mermaid\b/.test(props.className || '')) {
    return undefined
  }
  // Only the newline that ends the fence; trailing spaces and blank lines
  // are part of what was written and are copied as written.
  return fencedSource(props.children).replace(/\n$/, '')
}

function missingDocumentFragment(fragment: string): string {
  return `Section "${fragment}" was not found in this document.`
}

function followMarkdownLink(
  event: ReactMouseEvent<HTMLDivElement>,
  documentPath: string,
  onOpen: (path: string, fragment?: string) => void,
  onError: (message: string | undefined) => void,
  onSection: (fragment: string) => void,
) {
  if (
    event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
  ) {
    return
  }
  const link = event.target instanceof Element ? event.target.closest('a') : null
  const href = link?.getAttribute('href')
  if (!link || href == null || !event.currentTarget.contains(link)) {
    return
  }
  const target = resolveDocumentLink(documentPath, href)
  if (target.kind === 'external') {
    return
  }
  event.preventDefault()
  if (target.kind === 'invalid') {
    onError(target.error)
    return
  }
  onError(undefined)
  if (target.path === documentPath) onSection(target.fragment || '')
  else onOpen(target.path, target.fragment)
}

function knowledgeTreeVisible(node: HTMLElement): boolean {
  const panel = node.closest('.sidebar-knowledge')
  return node.isConnected && !node.closest('[hidden]') &&
    (!panel || getComputedStyle(panel).display !== 'none')
}

/**
 * Whether focus is still where following a link leaves it: on the document
 * itself, or the reader, panel or page around it, where focus falls when the
 * link's old document is replaced. Not on anything the user has moved to
 * since, whether a control such as Preview or a link in the new document.
 */
function focusLeftWithReader(content: HTMLElement | null): boolean {
  const active = document.activeElement
  return !content || !active || active === content || active.contains(content)
}

function KnowledgeReader({
  file,
  fragment,
  listing,
  loading,
  mode,
  root,
  onOpenFolder,
  onOpenFile,
  onLoadAsset,
  onAsk,
  askUnavailableReason,
  onShowFiles,
  onClose,
  oracle,
  sessionTitle,
}: {
  file?: WorkspaceFile
  fragment?: string
  listing?: WorkspaceListing
  loading: boolean
  mode: KnowledgePanelMode
  root: KnowledgeRoot
  onOpenFolder: (path: string) => void
  onOpenFile: (path: string, fragment?: string) => void
  onLoadAsset: MarkdownImageLoader
  onAsk: (file: WorkspaceFile) => void
  askUnavailableReason?: string
  onShowFiles: () => void
  onClose: () => void
  /** Oracle's button, for the phone header that replaces Knowledge's own. */
  oracle?: ReactNode
  sessionTitle?: string
}) {
  const [raw, setRaw] = useState(false)
  const [linkError, setLinkError] = useState<string>()
  const contentRef = useRef<HTMLDivElement>(null)
  const contentScrollTop = useRef(0)
  const previousFilePath = useRef(file?.path)
  const components = useMemo(
    () => markdownComponentsFor(file?.path || '.', onLoadAsset),
    [file?.path, onLoadAsset],
  )
  const markdownDocument = useMarkdownDocument(
    file?.kind === 'markdown' && !raw ? file.content || '' : undefined,
    components,
  )
  // A Markdown preview is drawn in the background; until then its anchors,
  // headings, and full height are not on the page.
  const documentReady = markdownDocument.ready || !(file?.kind === 'markdown' && !raw)
  // Sections are looked for in a Markdown file's drawn Preview.
  const previewReady = file?.kind !== 'markdown' || (!raw && markdownDocument.ready)

  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) {
      previousFilePath.current = file?.path
      return
    }
    if (previousFilePath.current !== file?.path) {
      contentScrollTop.current = 0
    } else if (mode !== 'hidden' && documentReady) {
      if (contentScrollTop.current === 0) {
        contentScrollTop.current = content.scrollTop
      }
      content.scrollTop = contentScrollTop.current
    }
    previousFilePath.current = file?.path
  }, [file, mode, documentReady])

  // Opening a file or a section is a navigation. The top is there at once. A
  // section waits for the drawn Preview, through a switch to Source and back,
  // so one further down is never reported missing. A reader who scrolls the
  // Preview, or moves focus into it, before then keeps their place. A hidden
  // reader has nothing to scroll, so its navigation waits to be shown. The
  // section's heading takes focus only if focus is still where the link left it.
  const navigation = useRef<{ handled: boolean; fragment?: string }>({ handled: true })
  // Taken before the browser handles more input, so a reader's first scroll counts.
  useLayoutEffect(() => {
    navigation.current = { handled: false, fragment }
  }, [file?.path, fragment])
  useEffect(() => {
    const pending = navigation.current
    if (pending.handled || mode === 'hidden' || (pending.fragment !== undefined && !previewReady)) return undefined
    const frame = requestAnimationFrame(() => {
      // The reader may have taken their place since this was scheduled.
      if (pending.handled) return
      pending.handled = true
      const content = contentRef.current
      if (pending.fragment !== undefined) {
        if (!scrollToDocumentFragment(content, pending.fragment, focusLeftWithReader(content))) {
          setLinkError(missingDocumentFragment(pending.fragment))
        }
      } else if (content) {
        content.scrollTop = 0
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [file?.path, fragment, mode, previewReady])
  // A section of this document: shown now if it is drawn, else once it is.
  const showSection = (section: string) => {
    navigation.current.handled = true
    if (scrollToDocumentFragment(contentRef.current, section)) return
    if (previewReady) setLinkError(missingDocumentFragment(section))
    else navigation.current = { handled: false, fragment: section }
  }
  const keepReaderPlace = (event: SyntheticEvent<HTMLDivElement>) => {
    if (documentReady || !isReaderScroll(event)) return
    navigation.current.handled = true
    // Nor is a remembered offset restored over the reader's own.
    contentScrollTop.current = 0
  }
  // Moving focus into the new document, as to one of its links, takes the
  // reader's place there too, where it stays in view.
  const keepFocusedPlace = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (navigation.current.handled || event.target === event.currentTarget) return
    navigation.current.handled = true
    contentScrollTop.current = 0
  }

  const outline = markdownDocument.outline
  const crumbs = breadcrumbSegments(file?.path ?? listing?.path ?? '.', root.name)

  if (!file) {
    return (
      <div className="knowledge-reader knowledge-reader--empty">
        <BookOpen size={26} />
        <h3>{loading ? 'Opening your knowledge' : 'Choose a document'}</h3>
        <p>
          {loading
            ? 'Loading...'
            : 'Open the file explorer to choose a document. Your conversation and draft stay in place.'}
        </p>
        {!loading ? (
          <button className="primary-button" onClick={onShowFiles} type="button">
            <FolderOpen aria-hidden="true" size={16} />
            Browse files
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="knowledge-reader">
      <div className="workspace-preview__header">
        <button
          aria-label="Back to files"
          className="icon-button knowledge-reader__back"
          onClick={onShowFiles}
          type="button"
        >
          <ChevronLeft aria-hidden="true" size={19} />
        </button>
        <WorkspaceFileIcon kind={file.kind} size={18} />
        <div>
          <strong title={`${root.computerName}: ${workspaceAbsolutePath(root.path, file.path)}`}>
            {file.name}
          </strong>
          {sessionTitle ? <small className="knowledge-reader__session">{sessionTitle}</small> : null}
        </div>
        <DocumentViewControls
          markdown={file.kind === 'markdown'}
          previewable={file.kind === 'markdown' || file.kind === 'html'}
          onRawChange={setRaw}
          onSelectHeading={(heading) => {
            if (!scrollToDocumentHeading(contentRef.current, heading.index)) {
              setLinkError(missingDocumentFragment(heading.id))
            }
          }}
          outline={outline}
          raw={raw}
        />
        {oracle}
        <button
          aria-label="Return to conversation"
          className="icon-button knowledge-reader__close"
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      <nav
        aria-label="Knowledge breadcrumb"
        className="workspace-crumbs knowledge-reader__crumbs"
      >
        {crumbs.map((crumb, index) => (
          <span
            className={index === crumbs.length - 1 ? 'knowledge-reader__file-crumb' : undefined}
            key={crumb.path}
          >
            {index > 0 ? (
              <span aria-hidden="true" className="workspace-crumbs__sep">
                /
              </span>
            ) : null}
            <button
              aria-current={index === crumbs.length - 1 ? 'page' : undefined}
              disabled={loading}
              onClick={() => {
                if (index === crumbs.length - 1) {
                  return
                }
                onOpenFolder(crumb.path)
              }}
              type="button"
            >
              {crumb.name}
            </button>
          </span>
        ))}
      </nav>
      {linkError ? <p className="form-error" role="alert">{linkError}</p> : null}
      <div
        className={`workspace-preview__content${
          file.kind === 'markdown' && !raw ? ' markdown-body' : ''
        }${
          file.kind === 'html' && !raw
            ? ' workspace-preview__content--html'
            : ''
        }`}
        onClick={(event) =>
          followMarkdownLink(event, file.path, onOpenFile, setLinkError, showSection)
        }
        onFocus={keepFocusedPlace}
        onKeyDown={keepReaderPlace}
        onPointerDown={keepReaderPlace}
        onScroll={(event) => {
          // While a document is still being drawn its height is short, and
          // the clamped position must not replace the reader's place.
          if (documentReady) {
            contentScrollTop.current = event.currentTarget.scrollTop
          }
        }}
        onTouchMove={keepReaderPlace}
        onWheel={keepReaderPlace}
        ref={contentRef}
      >
        {file.kind === 'pdf' ? (
          <PdfViewer file={file} />
        ) : file.kind === 'image' ? (
          <WorkspaceImage file={file} />
        ) : file.kind === 'html' && !raw ? (
          <HtmlPreview name={file.name} source={file.content || ''} />
        ) : file.kind === 'markdown' && !raw ? (
          markdownDocument.content
        ) : (
          <pre>{file.content}</pre>
        )}
      </div>
      <div className="knowledge-reader__context">
        <div>
          <span className="knowledge-reader__read-only">Read-only on {root.computerName}</span>
          <p className="knowledge-reader__hint" id="knowledge-ask-hint">
            {askUnavailableReason || 'Adds to your draft. You choose when to send.'}
          </p>
        </div>
        <button
          aria-describedby="knowledge-ask-hint"
          aria-label="Ask agent about file"
          disabled={loading || Boolean(askUnavailableReason)}
          onClick={() => onAsk(file)}
          title={askUnavailableReason || 'Add a file reference to your draft without sending'}
          type="button"
        >
          <MessageSquare size={14} />
          Add to draft
        </button>
      </div>
    </div>
  )
}

function WorkspaceDialog({
  initialKind,
  initialPath,
  insertUnavailableReason,
  session,
  onClose,
  onInsert,
  onMoved,
}: {
  initialKind?: 'file' | 'folder'
  initialPath?: string
  insertUnavailableReason?: string
  session: ManagedSession
  onClose: () => void
  onInsert: (file: WorkspaceFile, ask: boolean) => void
  onMoved: (session: ManagedSession) => void
}) {
  const [listing, setListing] = useState<WorkspaceListing>()
  const [file, setFile] = useState<WorkspaceFile>()
  const [raw, setRaw] = useState(false)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<WorkspaceSearchResult[]>()
  const [loading, setLoading] = useState(true)
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState<string>()
  const [directoryHistory, setDirectoryHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const previewContentRef = useRef<HTMLDivElement>(null)
  const workspaceRequest = useRef(0)
  const directoryHistoryRef = useRef<string[]>([])
  const historyIndexRef = useRef(-1)
  const [documentHistory, setDocumentHistory] = useState<NavigationEntry[]>([])
  const [documentIndex, setDocumentIndex] = useState(-1)
  const documentHistoryRef = useRef<NavigationEntry[]>([])
  const documentIndexRef = useRef(-1)
  const pendingScrollRef = useRef<number | undefined>(undefined)
  const pendingFragmentRef = useRef<string | undefined>(undefined)

  const updateDocumentHistory = useCallback(
    (history: NavigationEntry[], index: number) => {
      documentHistoryRef.current = history
      documentIndexRef.current = index
      setDocumentHistory(history)
      setDocumentIndex(index)
    },
    [],
  )

  const updateDirectoryHistory = useCallback(
    (history: string[], index: number) => {
      directoryHistoryRef.current = history
      historyIndexRef.current = index
      setDirectoryHistory(history)
      setHistoryIndex(index)
    },
    [],
  )

  const openDirectory = useCallback(
    async (
      path = '.',
      navigation:
        | { kind: 'history'; index: number }
        | { kind: 'push' | 'refresh' | 'reset' } = { kind: 'push' },
    ) => {
      const request = ++workspaceRequest.current
      setLoading(true)
      setError(undefined)
      setFile(undefined)
      setResults(undefined)
      try {
        const nextListing = await listWorkspace(
          session.computerId,
          session.id,
          path,
        )
        if (request !== workspaceRequest.current) {
          return false
        }
        setListing(nextListing)
        if (navigation.kind === 'reset') {
          updateDirectoryHistory([nextListing.path], 0)
        } else if (navigation.kind === 'history') {
          updateDirectoryHistory(
            directoryHistoryRef.current,
            navigation.index,
          )
        } else if (navigation.kind === 'push') {
          const current = directoryHistoryRef.current
          const currentIndex = historyIndexRef.current
          if (current[currentIndex] !== nextListing.path) {
            const next = [
              ...current.slice(0, currentIndex + 1),
              nextListing.path,
            ]
            updateDirectoryHistory(next, next.length - 1)
          }
        }
        return true
      } catch (caught) {
        if (request === workspaceRequest.current) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
        return false
      } finally {
        if (request === workspaceRequest.current) {
          setLoading(false)
        }
      }
    },
    [session.computerId, session.id, updateDirectoryHistory],
  )

  const openFile = useCallback(
    async (
      path: string,
      restoreScroll?: number,
      fragment?: string,
    ): Promise<boolean> => {
      const request = ++workspaceRequest.current
      setLoading(true)
      setError(undefined)
      try {
        const nextFile = await readWorkspaceFile(
          session.computerId,
          session.id,
          path,
        )
        if (request === workspaceRequest.current) {
          if (restoreScroll === undefined) {
            // Remember where the reader was before leaving the current entry.
            // The preview may already be unmounted (Back to files), in which
            // case the offset recorded while scrolling is still the right one.
            const leaving = previewContentRef.current
            const remembered = leaving
              ? rememberScroll(
                  documentHistoryRef.current,
                  documentIndexRef.current,
                  leaving.scrollTop,
                )
              : documentHistoryRef.current
            const pushed = pushNavigation(remembered, documentIndexRef.current, {
              path,
              kind: 'file',
            })
            updateDocumentHistory(pushed.history, pushed.index)
          }
          pendingScrollRef.current = restoreScroll
          pendingFragmentRef.current = fragment
          setFile(nextFile)
          setRaw(false)
          return true
        }
        return false
      } catch (caught) {
        if (request === workspaceRequest.current) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
        return false
      } finally {
        if (request === workspaceRequest.current) {
          setLoading(false)
        }
      }
    },
    [session.computerId, session.id, updateDocumentHistory],
  )

  function rememberCurrentScroll() {
    const element = previewContentRef.current
    const index = documentIndexRef.current
    const history = documentHistoryRef.current
    if (!element || !history[index]) {
      return
    }
    // Mutating the mirror keeps Back accurate without re-rendering on scroll.
    history[index] = { ...history[index], scrollTop: element.scrollTop }
  }

  function navigateDocument(index: number) {
    const entry = documentHistoryRef.current[index]
    if (!entry || loading) {
      return
    }
    const leaving = previewContentRef.current
    const remembered = leaving
      ? rememberScroll(
          documentHistoryRef.current,
          documentIndexRef.current,
          leaving.scrollTop,
        )
      : documentHistoryRef.current
    updateDocumentHistory(remembered, documentIndexRef.current)
    void openFile(entry.path, entry.scrollTop ?? 0).then((opened) => {
      // Move the cursor only after the document is actually on screen,
      // otherwise a failed read leaves the index pointing at the wrong entry.
      if (opened) {
        updateDocumentHistory(documentHistoryRef.current, index)
      }
    })
  }

  function navigateHistory(index: number) {
    const path = directoryHistoryRef.current[index]
    if (!path || loading) {
      return
    }
    void openDirectory(path, { kind: 'history', index })
  }

  async function submitSearch(event: FormEvent) {
    event.preventDefault()
    if (search.trim().length < 2) return
    const request = ++workspaceRequest.current
    setLoading(true)
    setError(undefined)
    setFile(undefined)
    try {
      const response = await searchWorkspace(
        session.computerId,
        session.id,
        search,
        listing?.path,
      )
      if (request === workspaceRequest.current) {
        setResults(response.results)
      }
    } catch (caught) {
      if (request === workspaceRequest.current) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      if (request === workspaceRequest.current) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    updateDirectoryHistory([], -1)
    void (async () => {
      if (!initialPath) {
        await openDirectory('.', { kind: 'reset' })
        return
      }
      if (initialKind === 'folder') {
        await openDirectory(initialPath, { kind: 'reset' })
        return
      }
      const separator = initialPath.lastIndexOf('/')
      const opened = await openDirectory(
        separator >= 0 ? initialPath.slice(0, separator) : '.',
        { kind: 'reset' },
      )
      if (opened) {
        await openFile(initialPath)
      }
    })()
    return () => {
      workspaceRequest.current += 1
    }
  }, [
    initialKind,
    initialPath,
    openDirectory,
    openFile,
    updateDirectoryHistory,
  ])

  const markdownComponents = useMemo(
    () =>
      markdownComponentsFor(file?.path || '.', (assetPath) =>
        readWorkspaceFile(session.computerId, session.id, assetPath),
      ),
    [file?.path, session.computerId, session.id],
  )
  const markdownDocument = useMarkdownDocument(
    file?.kind === 'markdown' && !raw ? file.content || '' : undefined,
    markdownComponents,
  )
  // A Markdown preview is drawn in the background; until then its anchors,
  // headings, and full height are not on the page.
  const documentReady = markdownDocument.ready || !(file?.kind === 'markdown' && !raw)
  // Sections and offsets are looked for in a Markdown file's drawn Preview.
  const previewReady = file?.kind !== 'markdown' || (!raw && markdownDocument.ready)

  // What a newly opened document should show is taken when it arrives. Its
  // top is there at once. A remembered offset or a section waits for the drawn
  // Preview, through a switch to Source and back, unless the reader scrolls
  // the Preview before then.
  const arrival = useRef<{ handled: boolean; top: number; fragment?: string }>({ handled: true, top: 0 })
  // Taken before the browser handles more input, so a reader's first scroll counts.
  useLayoutEffect(() => {
    arrival.current = { handled: false, top: pendingScrollRef.current ?? 0, fragment: pendingFragmentRef.current }
    pendingScrollRef.current = undefined
    pendingFragmentRef.current = undefined
  }, [file?.path])
  useEffect(() => {
    const pending = arrival.current
    if (pending.handled || ((pending.fragment !== undefined || pending.top > 0) && !previewReady)) {
      return undefined
    }
    const frame = requestAnimationFrame(() => {
      pending.handled = true
      const element = previewContentRef.current
      if (pending.fragment !== undefined) {
        if (!scrollToDocumentFragment(element, pending.fragment)) {
          setError(missingDocumentFragment(pending.fragment))
        }
      } else if (element) {
        element.scrollTop = pending.top
      }
    })
    return () => cancelAnimationFrame(frame)
    // Toggling Rendered/Raw is not navigation: it only lets an arrival still
    // waiting for the Preview complete, and never throws the reader to the top.
  }, [file?.path, previewReady])
  // A section of this document: shown now if it is drawn, else once it is.
  const showSection = (section: string) => {
    arrival.current.handled = true
    if (scrollToDocumentFragment(previewContentRef.current, section)) return
    if (previewReady) setError(missingDocumentFragment(section))
    else arrival.current = { handled: false, top: 0, fragment: section }
  }
  const keepReaderPlace = (event: SyntheticEvent<HTMLDivElement>) => {
    if (!documentReady && isReaderScroll(event)) arrival.current.handled = true
  }

  const outline = markdownDocument.outline

  const crumbs = breadcrumbSegments(
    listing?.path ?? '.',
    session.cwd.split('/').filter(Boolean).at(-1) || '~',
  )
  const selectedFolder = workspaceAbsolutePath(
    session.cwd,
    listing?.path || '.',
  )
  const sessionBusy =
    session.status === 'running' || session.status === 'waiting'

  async function moveHere() {
    if (!listing || sessionBusy) {
      return
    }
    if (/[\r\n]/.test(selectedFolder)) {
      setError('Folder paths cannot contain line breaks')
      return
    }
    setMoving(true)
    setError(undefined)
    try {
      onMoved(
        await executeCommand(session.computerId, session.id, {
          command: `/cwd ${selectedFolder}`,
          enqueue: false,
        }),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setMoving(false)
    }
  }

  return (
    <DialogFrame
      className={`workspace-dialog ${
        file ? 'workspace-dialog--previewing' : ''
      }`}
      eyebrow={`${session.computerName} · ${shortPath(session.cwd)}`}
      onClose={onClose}
      title="Session files"
    >
      <form className="workspace-search" onSubmit={submitSearch}>
        <Search size={16} />
        <input
          aria-label="Search workspace"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search files and text"
          value={search}
        />
        <button disabled={search.trim().length < 2} type="submit">
          Search
        </button>
      </form>
      {error ? <p className="form-error">{error}</p> : null}
      <div
        className={`workspace-layout ${
          file ? 'workspace-layout--previewing' : ''
        }`}
      >
        <aside className="workspace-tree">
          <div className="workspace-tree__path">
            <div className="workspace-tree__navigation">
              <button
                aria-label="Back folder"
                disabled={historyIndex <= 0 || loading}
                onClick={() => navigateHistory(historyIndex - 1)}
                type="button"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                aria-label="Forward folder"
                disabled={
                  historyIndex < 0 ||
                  historyIndex >= directoryHistory.length - 1 ||
                  loading
                }
                onClick={() => navigateHistory(historyIndex + 1)}
                type="button"
              >
                <ChevronRight size={15} />
              </button>
              <button
                aria-label="Parent folder"
                disabled={!listing?.parent || loading}
                onClick={() =>
                  void openDirectory(listing?.parent || '.', { kind: 'push' })
                }
                type="button"
              >
                <ArrowUp size={15} />
              </button>
              <nav aria-label="Folder breadcrumb" className="workspace-crumbs">
                {crumbs.map((crumb, index) => (
                  <span key={crumb.path}>
                    {index > 0 ? (
                      <span aria-hidden="true" className="workspace-crumbs__sep">
                        /
                      </span>
                    ) : null}
                    <button
                      aria-current={
                        index === crumbs.length - 1 ? 'page' : undefined
                      }
                      disabled={loading}
                      onClick={() => {
                        if (index === crumbs.length - 1) {
                          return
                        }
                        void openDirectory(crumb.path, { kind: 'push' })
                      }}
                      title={workspaceAbsolutePath(session.cwd, crumb.path)}
                      type="button"
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))}
              </nav>
            </div>
            <div className="workspace-tree__actions">
              {results ? (
                <button
                  onClick={() =>
                    void openDirectory(listing?.path, { kind: 'refresh' })
                  }
                  type="button"
                >
                  <ChevronLeft size={15} /> Files
                </button>
              ) : listing ? (
                <>
                  <button
                    disabled={loading || moving || sessionBusy}
                    onClick={() => void moveHere()}
                    title={
                      sessionBusy
                        ? 'Wait for the current agent turn to finish'
                        : `Move chat to ${selectedFolder}`
                    }
                    type="button"
                  >
                    <FolderOpen size={14} />
                    {moving ? 'Moving…' : 'Move here'}
                  </button>
                </>
              ) : null}
            </div>
          </div>
          {loading ? (
            <LoaderCircle className="activity-message__spinner" size={18} />
          ) : results ? (
            results.map((result) => (
              <button
                className="workspace-entry"
                key={result.path}
                onClick={() => void openFile(result.path)}
                type="button"
              >
                <FileText size={15} />
                <span>
                  <strong>{result.name}</strong>
                  <small>{result.snippet || result.path}</small>
                </span>
              </button>
            ))
          ) : (
            (listing ? orderedWorkspaceEntries(listing.entries) : []).map((entry) => (
              <button
                className="workspace-entry"
                key={entry.path}
                onClick={() =>
                  entry.kind === 'directory'
                    ? void openDirectory(entry.path)
                    : void openFile(entry.path)
                }
                type="button"
              >
                {entry.kind === 'directory' ? (
                  <Folder size={15} />
                ) : (
                  <WorkspaceFileIcon kind={entry.kind} size={15} />
                )}
                <span>
                  <strong>{entry.name}</strong>
                  {entry.size !== undefined ? (
                    <small>{Math.max(1, Math.ceil(entry.size / 1024))} KiB</small>
                  ) : null}
                </span>
              </button>
            ))
          )}
        </aside>
        <section className="workspace-preview">
          {!file ? (
            <div className="workspace-preview__empty">
              <BookOpen size={24} />
              <p>Select an HTML, Markdown, text, image, or PDF file.</p>
            </div>
          ) : (
            <>
              <div className="workspace-preview__header">
                <button
                  aria-label="Back to files"
                  className="workspace-preview__back"
                  onClick={() => setFile(undefined)}
                  type="button"
                >
                  <ChevronLeft size={16} />
                </button>
                <WorkspaceFileIcon kind={file.kind} size={18} />
                <div>
                  <strong title={file.name}>{file.name}</strong>
                  <small>{file.path}</small>
                </div>
                {documentHistory.length > 1 ? (
                  <>
                    <button
                      aria-label="Previous document"
                      disabled={documentIndex <= 0 || loading}
                      onClick={() => navigateDocument(documentIndex - 1)}
                      type="button"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      aria-label="Next document"
                      disabled={
                        documentIndex < 0 ||
                        documentIndex >= documentHistory.length - 1 ||
                        loading
                      }
                      onClick={() => navigateDocument(documentIndex + 1)}
                      type="button"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </>
                ) : null}
                <DocumentViewControls
                  key={file.path}
                  markdown={file.kind === 'markdown'}
                  previewable={file.kind === 'markdown' || file.kind === 'html'}
                  onRawChange={setRaw}
                  onSelectHeading={(heading) => {
                    if (!scrollToDocumentHeading(previewContentRef.current, heading.index)) {
                      setError(missingDocumentFragment(heading.id))
                    }
                  }}
                  outline={outline}
                  raw={raw}
                />
              </div>
              <div className="workspace-preview__actions">
                <button
                  aria-describedby={insertUnavailableReason ? 'workspace-insert-hint' : undefined}
                  disabled={loading || Boolean(insertUnavailableReason)}
                  onClick={() => onInsert(file, false)}
                  type="button"
                >
                  Insert path
                </button>
                <button
                  aria-describedby={insertUnavailableReason ? 'workspace-insert-hint' : undefined}
                  disabled={loading || Boolean(insertUnavailableReason)}
                  onClick={() => onInsert(file, true)}
                  type="button"
                >
                  Ask agent about file
                </button>
              </div>
              {insertUnavailableReason ? (
                <p className="workspace-preview__hint" id="workspace-insert-hint" role="status">
                  {insertUnavailableReason}
                </p>
              ) : null}
              <div
                className={`workspace-preview__content${
                  file.kind === 'markdown' && !raw ? ' markdown-body' : ''
                }${
                  file.kind === 'html' && !raw
                    ? ' workspace-preview__content--html'
                    : ''
                }`}
                onClick={(event) =>
                  followMarkdownLink(
                    event,
                    file.path,
                    (path, fragment) => void openFile(path, undefined, fragment),
                    setError,
                    showSection,
                  )
                }
                onKeyDown={keepReaderPlace}
                onPointerDown={keepReaderPlace}
                onScroll={() => {
                  // A document still being drawn is short; its clamped
                  // offset must not replace the reader's place.
                  if (documentReady) rememberCurrentScroll()
                }}
                onTouchMove={keepReaderPlace}
                onWheel={keepReaderPlace}
                ref={previewContentRef}
              >
                {file.kind === 'pdf' ? (
                  <PdfViewer file={file} />
                ) : file.kind === 'image' ? (
                  <WorkspaceImage file={file} />
                ) : file.kind === 'html' && !raw ? (
                  <HtmlPreview name={file.name} source={file.content || ''} />
                ) : file.kind === 'markdown' && !raw ? (
                  markdownDocument.content
                ) : (
                  <pre>{file.content}</pre>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </DialogFrame>
  )
}

/**
 * The session to show when the selection names none that exists: the first
 * listed, passing over any whose close is in flight, or none when every one is.
 */
function fallbackSessionKey(
  sessions: readonly ManagedSession[],
  closing: ReadonlySet<string>,
): string | undefined {
  const fallback = sessions.find((session) => !closing.has(sessionKey(session)))
  return fallback ? sessionKey(fallback) : undefined
}

function canReadLater(session: ManagedSession | undefined): session is ManagedSession {
  return Boolean(session && session.isOpen !== false && !session.archivedAt && !session.closedAt)
}

function findReadLaterFocusTarget(sidebar: HTMLElement | null, key: string | undefined) {
  if (!sidebar || !key) return
  const rows = sidebar.querySelectorAll<HTMLButtonElement>('.session-item__open[data-session-key]')
  return Array.from(rows).find((button) => button.dataset.sessionKey === key) ??
    sidebar.querySelector<HTMLElement>('.session-list__heading h2')
}

/**
 * The session this browser last opened, as it remembered it, and when the hub
 * says it was opened, once the hub has answered.
 */
function isSessionOpen(value: unknown): value is SessionOpen {
  const { browser, count } = (value ?? {}) as Record<string, unknown>
  return typeof browser === 'string' && typeof count === 'number'
}

function readStoredLastOpened(): { key: string; open?: SessionOpen } | undefined {
  const stored = readStoredOrder<unknown>(LAST_OPENED_STORAGE_KEY, undefined)
  if (!stored || typeof stored !== 'object') return undefined
  const { computerId, sessionId, open } = stored as Record<string, unknown>
  return typeof computerId === 'string' && computerId && typeof sessionId === 'string' && sessionId
    ? {
        key: sessionKey({ computerId, id: sessionId }),
        open: isSessionOpen(open) ? open : undefined,
      }
    : undefined
}

/**
 * The first of `lastOpened` the page can start at: listed, neither closed nor
 * closing, and its computer answered for it.
 */
function lastOpenedKey(
  sessions: readonly ManagedSession[],
  closing: ReadonlySet<string>,
  answeredFor: ReadonlySet<string> | undefined,
  lastOpened: readonly (string | undefined)[],
): string | undefined {
  for (const key of lastOpened) {
    const session = key
      ? sessions.find((candidate) => sessionKey(candidate) === key)
      : undefined
    if (
      key && session && !closing.has(key) && !session.closedAt && !session.archivedAt &&
      (!answeredFor || answeredFor.has(session.computerId))
    ) {
      return key
    }
  }
  return undefined
}

// After the page returns (unlock, wake), requests can fail before the network or
// tunnel is back. Such failures only mark the data stale and retry; an error is
// shown only if the hub stays unreachable this long after the page returned.
const HUB_UNREACHABLE_GRACE_MS = 30_000
const HUB_UNREACHABLE_MESSAGE = "Can't reach the hub. Retrying automatically…"
const HUB_RESTARTING_MESSAGE = "Can't reach the hub. It may be restarting. Retrying automatically…"
const HUB_RECONNECTING_MESSAGE = 'reconnecting to the hub'
// With the phone keyboard open an error shows above it while the visible height
// keeps the room v2's header (122), status line (52) and a one-line message box
// (131) need, with slack, plus one notice (72, a two-line error), plus the
// tallest top inset (62, iPhone's Dynamic Island): the shell sits below the
// inset, so what remains fits on every phone. The bar is capped to what is
// left of the shell above that room; a longer error scrolls within it.
const KEYBOARD_ERROR_ROOM = 310
const KEYBOARD_ERROR_MIN_HEIGHT = KEYBOARD_ERROR_ROOM + 72 + 62
// The resume loop's own words are said only for reads the hub never answered.
const isNoAnswerText = (text: string) =>
  text === HUB_UNREACHABLE_MESSAGE || text === HUB_RESTARTING_MESSAGE || isNoAnswerMessage(text)
// A hidden error that only said the hub wasn't answering would show again once
// nothing names the cause, and is stale by then: it goes with the load banner.
const withoutNoAnswer = (current: string | undefined) =>
  current !== undefined && isNoAnswerText(current) ? undefined : current

function AppWorkspace({ settingsClient }: { settingsClient: SettingsProfileClient }) {
  const desktopRail = usePreviewFeature('desktopRail')
  const uiV2 = usePreviewFeature('uiV2')
  const notificationPanel = usePreviewFeature('notificationPanel')
  const schedulerView = usePreviewFeature('schedulerView')
  const hostMonitorView = usePreviewFeature('hostMonitorView')
  const notifications = useNotifications(notificationPanel)
  const [scheduleLink, setScheduleLink] = useState(() => readScheduleLink(window.location.href))
  const [shellView, setShellView] = useState<string>()
  const initialScheduleLink = useRef(scheduleLink)
  useEffect(() => {
    if (!schedulerView || !initialScheduleLink.current) return
    setScheduleLink(initialScheduleLink.current)
    setShellView('scheduler')
    initialScheduleLink.current = undefined
  }, [schedulerView])
  const initialLocationSelection = useRef(readSelectionFromLocation())
  const initialSessionNavigation = useRef(readStoredSessionNavigation())
  const [sessions, setSessions] = useState<ManagedSession[]>([])
  const [computers, setComputers] = useState<ComputerSummary[]>([])
  const managerListenersRef = useRef(new Set<(event: ManagerEvent) => void>())
  const [scheduleProposalEpoch, setScheduleProposalEpoch] = useState(0)
  const authoritativeRefreshRef = useRef<() => Promise<void>>(async () => undefined)
  const pairingSnapshotRetry = useRef(false)
  const authoritativeRefreshGeneration = useRef(0)
  const [refreshState, setRefreshState] = useState<'fresh' | 'refreshing' | 'stale'>('fresh')
  const [refreshMessage, setRefreshMessage] = useState<string>()
  // Why the event socket can't reach the hub, once that outlasts its grace.
  const [connectionNotice, setConnectionNotice] = useState<ConnectionCause>()
  const [hubSocketLost, setHubSocketLost] = useState(false)
  const reconnectHubRef = useRef<() => void>(() => undefined)
  const subscribeManager = useCallback((listener: (event: ManagerEvent) => void) => {
    managerListenersRef.current.add(listener)
    return () => {
      managerListenersRef.current.delete(listener)
    }
  }, [])
  // A notification about Oracle opens the app at its panel.
  const [overlayOracleOpen, setOverlayOracleOpen] = useState(
    () => new URLSearchParams(window.location.search).get('oracle') === 'open',
  )
  const [oraclePlacement, setOraclePlacement] = useState<OraclePlacement>(
    readOraclePlacement,
  )
  const [oracleFocusRequest, setOracleFocusRequest] = useState(0)
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth)
  const desktopLayout = viewportWidth > 960
  const v2Desktop = uiV2 && desktopLayout
  const v2Phone = uiV2 && !desktopLayout
  const railWidth = desktopLayout ? (v2Desktop ? 56 : desktopRail ? 64 : 0) : 0
  // The open Oracle panel's width; the timeline dock moves beside it.
  const [oraclePanelWidth, setOraclePanelWidth] = useState<number>()
  const [oracleIndicator, setOracleIndicator] = useState<OracleIndicator>({
    available: false,
    status: 'idle',
    unread: false,
    queued: 0,
  })
  const phoneOracleOpen = v2Phone && overlayOracleOpen && oracleIndicator.available
  const oracleControlRef = useRef<OracleControl | undefined>(undefined)
  const changeOraclePlacement = useCallback((next: OraclePlacement) => {
    setOraclePlacement(next)
    writeStored(oraclePlacementStorageKey, next)
  }, [])
  const [backgroundTaskSnapshots, setBackgroundTaskSnapshots] = useState<
    Record<string, BackgroundTaskSnapshot>
  >({})
  const [selectedKey, setSelectedKey] = useState<string>()
  const [readLaterReveal, setReadLaterReveal] = useState<{
    key: string
    hidden: boolean
    categoryId?: string
    categoryCollapsed?: boolean
  }>()
  const readLaterFocusRef = useRef<string>(undefined)
  const readLaterRequestRef = useRef<symbol>(undefined)
  const stayInSessionListRef = useRef(Boolean(initialLocationSelection.current.readLaterList))
  const queuedDispatchInFlight = useRef(new Map<string, string>())
  const composerInitialReadFailure = useRef<string | undefined>(undefined)
  const initialComposerStorage = useRef<ComposerStorageSnapshot | undefined>(
    undefined,
  )
  const [composerDrafts, setComposerDrafts] = useState<ComposerDrafts>(() => {
    if (initialComposerStorage.current) {
      return readComposerDrafts(initialComposerStorage.current)
    }
    try {
      const snapshot = readComposerStorageSnapshot()
      initialComposerStorage.current = snapshot
      return readComposerDrafts(snapshot)
    } catch (error) {
      composerInitialReadFailure.current = composerReadFailureMessage(error)
      return {}
    }
  })
  const [composerStorageError, setComposerStorageError] =
    useState<string | undefined>(composerInitialReadFailure.current)
  const initialComposerDraftText = useRef<Record<string, string> | undefined>(
    undefined,
  )
  if (!initialComposerDraftText.current) {
    initialComposerDraftText.current = Object.fromEntries(
      Object.entries(composerDrafts)
        .filter(([, draft]) => Boolean(draft.text))
        .map(([key, draft]) => [key, draft.text]),
    )
  }
  const composerDraftsRef = useRef(composerDrafts)
  const editingQueuedPrompts = useMemo(() => queuedEditOwners(composerDrafts), [composerDrafts])
  const unconfirmedQueuedPrompts = useMemo(() => queuedEditOwners(composerDrafts, true), [composerDrafts])
  const composerAcceptanceReceipts = useRef(
    initialComposerStorage.current?.receipts || [],
  )
  const composerMounted = useRef(true)
  const composerHistoryRef = useRef<Record<string, ComposerHistoryState>>({})
  const composerEditRef = useRef<
    | {
        key: string
        before: string
        start: number
        end: number
        inputType: string
      }
    | undefined
  >(undefined)
  const [renameOpen, setRenameOpen] = useState(false)
  const [runtimeOpen, setRuntimeOpen] = useState(false)
  // Side questions belong to the session they were asked about and live only
  // as long as this page: they are never part of the conversation.
  // Per session, so a question keeps running while another session is open
  // and its answer is waiting on return. Held for the life of the page only.
  const [sideQuestions, setSideQuestions] = useState<Record<string, SideThread>>({})
  const sideQuestionIdRef = useRef(0)
  const [resourcesView, setResourcesView] = useState<SessionResourcesView>()
  const resourcesViewId = useRef(0)
  const closeSessionResources = useCallback(() => setResourcesView(undefined), [])
  const [cwdOpen, setCwdOpen] = useState(false)
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [workspaceInitialPath, setWorkspaceInitialPath] = useState<string>()
  const [workspaceInitialKind, setWorkspaceInitialKind] = useState<
    'file' | 'folder'
  >()
  // Reading is a workspace mode: it survives a session switch so a document
  // being read full width is not dismissed by moving to another session.
  const [readerMode, setKnowledgeModeState] = useState<KnowledgePanelMode>(
    () => readKnowledgeMode(initialLocationSelection.current.file),
  )
  const [closedPanel, setClosedPanel] = useState<PanelTab | undefined>(() => {
    if (initialLocationSelection.current.file || overlayOracleOpen) return
    const stored = readStoredOrder<unknown>(closedPanelKey, undefined)
    return stored === 'oracle' || stored === 'knowledge' ? stored : undefined
  })
  const [oracleHost, setOracleHost] = useState<HTMLDivElement | null>(null)
  const panelTrigger = useRef<HTMLButtonElement>(null)
  // Show side panel was pressed, and its selected tab takes the focus once
  // shown. While Knowledge stands in for an Oracle still loading, this holds
  // Knowledge's focused tab, which hands the focus to Oracle's when it opens.
  const panelTabFocusRequest = useRef<boolean | HTMLElement>(false)
  // Show side panel was pressed while Oracle's availability was still loading.
  const showPending = useRef(false)
  // A file being opened in Knowledge while it stands in for Oracle keeps it
  // in front until the read ends; arriving makes Knowledge the chosen tab.
  const [standInOpen, setStandInOpen] = useState<{ read: number; arrived: boolean }>()
  // An Oracle notification takes precedence over a remembered reader. While
  // the hub is still loading, don't start a Knowledge restore speculatively.
  const knowledgeMode = v2Desktop && overlayOracleOpen && oracleIndicator.available
    ? 'hidden'
    : v2Desktop && readerMode === 'hidden' && !closedPanel && (oracleIndicator.unavailableReason || standInOpen)
      ? 'docked' : readerMode
  const oracleOpen = v2Desktop
    ? !closedPanel && knowledgeMode === 'hidden' && oracleIndicator.available
    : overlayOracleOpen
  const activeTab = knowledgeMode !== 'hidden' ? 'knowledge' : oracleOpen ? 'oracle' : undefined
  const panelMode = v2Desktop && oracleOpen ? 'docked' : knowledgeMode
  useEffect(() => {
    if (!v2Desktop) return
    if (closedPanel) writeStored(closedPanelKey, JSON.stringify(closedPanel))
    else clearStored(closedPanelKey)
  }, [closedPanel, v2Desktop])
  const knowledgePanelRef = useRef<HTMLElement>(null)
  const knowledgeTriggerRef = useRef<HTMLButtonElement>(null)
  const knowledgeOpenerRef = useRef<HTMLElement | null>(null)
  const knowledgeEntryRef = useRef<HTMLElement>(undefined)
  const knowledgeFocusRequest = useRef<{ opening: boolean; origin: Element | null }>(undefined)
  // A file or control focused in the phone drawer's tree as the window widens.
  const knowledgeTreeFocus = useRef<{ path?: string; steps?: number[] }>(undefined)
  const [locationKnowledgeTarget, setLocationKnowledgeTarget] = useState<
    { key: string; file: string } | undefined
  >(() => {
    const target = initialLocationSelection.current
    return target.selection && target.file
      ? { key: target.selection, file: target.file }
      : undefined
  })
  const [knowledgePositions, setKnowledgePositions] = useState<
    Record<string, KnowledgePosition>
  >(() => readStoredOrder('agentic-remote:knowledge-session-positions', {}))
  // Roots are browsable without a session, so reading position is kept under
  // a reserved key rather than being unreachable.
  const knowledgePanelKey = selectedKey || sessionlessKnowledgeKey
  const [roots, setRootsState] = useState<KnowledgeRoot[]>([])
  const [knowledgeRootsLoaded, setKnowledgeRootsLoaded] = useState(false)
  const [activeRootId, setActiveRootId] = useState<string | undefined>(() =>
    readStoredOrder<string | undefined>(
      'agentic-remote:knowledge-root',
      undefined,
    ),
  )
  // Folders are cached per path and loaded only when expanded, so the tree can
  // show structure without refetching a branch every time it reopens.
  const [knowledgeFolders, setKnowledgeFolders] = useState<KnowledgeFolders>({})
  const [knowledgeExpansion, setKnowledgeExpansion] = useState<{
    scope?: string
    paths: string[]
  }>({ paths: [] })
  const expandedKnowledge = knowledgeExpansion.paths
  const setExpandedKnowledge = useCallback((
    update: string[] | ((current: string[]) => string[]),
  ) => {
    setKnowledgeExpansion((current) => ({
      ...current,
      paths:
        typeof update === 'function'
          ? update(current.paths)
          : update,
    }))
  }, [])
  const [knowledgePath, setKnowledgePath] = useState(knowledgeRootPath)
  const [knowledgeFile, setKnowledgeFile] = useState<WorkspaceFile>()
  const [knowledgeFragment, setKnowledgeFragment] = useState<string>()
  const knowledgeFileStateRef = useRef(knowledgeFile)
  knowledgeFileStateRef.current = knowledgeFile
  const [knowledgeLoading, setKnowledgeLoading] = useState(false)
  const knowledgeLoadingRef = useRef(knowledgeLoading)
  knowledgeLoadingRef.current = knowledgeLoading
  const [addRootOpen, setAddRootOpen] = useState(false)
  const [rootPicker, setRootPicker] = useState<{
    id: number
    ownerKey?: string
    session?: KnowledgeRootSession
    revision?: number
  }>()
  const [rootChoice, setRootChoice] = useState<KnowledgeRootChoice>()
  const rootPickerSequence = useRef(0)
  const [rootPickerError, setRootPickerError] = useState<{ id: number; message: string }>()
  const [rootPickerSaving, setRootPickerSaving] = useState(false)
  const rootPickerSavingRef = useRef(false)
  const rootCreationOwner = useRef<{ key?: string; revision?: number } | undefined>(undefined)
  const [rootRemovalTarget, setRootRemovalTarget] = useState<KnowledgeRoot>()
  const [removingRoot, setRemovingRoot] = useState(false)
  const [rootRemovalError, setRootRemovalError] = useState<string>()
  const appliedSessionRootScope = useRef<string | undefined>(undefined)
  // Read from the socket handler, which is bound once and would otherwise
  // close over whichever roots existed when it was bound.
  const rootsRef = useRef<KnowledgeRoot[]>([])
  const setRoots = useCallback((
    update: KnowledgeRoot[] | ((current: KnowledgeRoot[]) => KnowledgeRoot[]),
  ) => {
    const next = typeof update === 'function' ? update(rootsRef.current) : update
    rootsRef.current = next
    setRootsState(next)
  }, [])
  const activeRootIdRef = useRef<string | undefined>(undefined)
  // Computers this browser has been told to forget. Held so an answer still
  // on its way can be discarded rather than restoring what was removed.
  const forgottenComputers = useRef(new Set<string>())
  const knowledgeComputerLifetimes = useRef(new Map<string, number>())
  const removedKnowledgeRoots = useRef(new Map<string, number>())
  const knowledgeRootRemovalSequence = useRef(0)
  const markKnowledgeRootRemoved = useCallback((rootId: string) => {
    removedKnowledgeRoots.current.set(rootId, ++knowledgeRootRemovalSequence.current)
  }, [])
  const knowledgeCatalogRequest = useRef(0)
  useEffect(() => {
    activeRootIdRef.current = activeRootId
  }, [activeRootId])
  const [addRootInitialLocation, setAddRootInitialLocation] = useState<{
    computerId: string
    path: string
  }>()
  const promptForEmptyKnowledgeRoot = useRef(false)
  // A single generation for every asynchronous knowledge operation. Anything
  // that changes what the panel should show bumps it once; every loader
  // captures it and checks it before writing. Three separate counters could
  // be bumped in different combinations, and each wrong combination was a
  // race.
  const knowledgeRequest = useRef(0)
  // Background file refreshes do not change the requested view. They still
  // need ordering of their own so a mode toggle cannot cancel navigation or
  // let an older refresh replace a newer one.
  const knowledgeFileRefreshRequest = useRef(0)
  // Moving within the tree abandons the file being read without changing the
  // view, so folder listings and retries already on their way still land.
  const knowledgeFileRead = useRef(0)
  // A view generation can contain several refreshes of the same branch.
  // Only the latest request owns its payload and loading indicator.
  const knowledgeFolderRequestId = useRef(0)
  const knowledgeFolderLoads = useRef(new Map<string, number>())
  const knowledgeRestoredKey = useRef<string>(undefined)
  const knowledgeOwnerKey = useRef<string>(undefined)
  // The session whose content the panel is actually showing.
  const knowledgeViewOwnerKey = useRef<string>(undefined)
  // Knowledge reopens in the layout it is saved to open in, which Knowledge
  // kept from standing in for Oracle shows without replacing.
  const knowledgeOpenModeRef = useRef<VisibleKnowledgePanelMode>(
    readSavedKnowledgeOpenMode() ?? (knowledgeMode === 'hidden' ? 'docked' : knowledgeMode),
  )
  // Sessions being cleared. Clear removes a session and creates a replacement,
  // and the removal reaches this client before the replacement id does, so
  // pruning has to wait or the position is lost on the way through.
  const clearingSessions = useRef(new Set<string>())
  const forgetKnowledgeSessionRef = useRef<(key: string) => void>(() => {})
  const moveKnowledgeSessionRef = useRef<(from: string, to: string) => void>(
    () => {},
  )
  const migrateSessionStateRef = useRef<(from: string, to: string) => void>(
    () => {},
  )
  // Which transcripts the reader has opened past the window, by session.
  const [expandedTranscripts, setExpandedTranscripts] = useState<
    Record<string, boolean>
  >({})
  // Which tool rows the reader has opened, by session.
  const [activityRows, setActivityRows] = useState<
    Record<string, ActivityRowStates>
  >({})
  // Which folded runs of calls the reader has opened or closed, by session.
  const [activityFolds, setActivityFolds] = useState<
    Record<string, ActivityFoldStates>
  >({})
  // Another session opens at its end, so moving to one releases the pins
  // that kept older closed rows and folds visible. An explicit fold choice
  // still wins over an open call inside it.
  const [activityRowsSession, setActivityRowsSession] = useState(selectedKey)
  if (activityRowsSession !== selectedKey) {
    setActivityRowsSession(selectedKey)
    setActivityRows((current) => releaseClosedActivityRows(current))
    setActivityFolds(releasePinnedActivityFolds)
  }
  // Stable per session. A fresh closure on every render defeats the memo the
  // transcript relies on, so every keystroke in the composer would rebuild
  // every row and walk the hidden history again.
  const expandSelectedTranscript = useCallback(() => {
    if (!selectedKey) {
      return
    }
    setExpandedTranscripts((current) => ({ ...current, [selectedKey]: true }))
    // Everything is inside the window now, so nothing needs keeping in place.
    setActivityRows((current) =>
      releaseClosedActivityRows(current, selectedKey),
    )
  }, [selectedKey])
  // Opening a row records it open. Closing it forgets it, unless the window
  // has moved past it: then it stays, closed, where the reader is, rather
  // than vanishing before it can be brought back into view.
  const toggleSelectedActivity = useCallback(
    (messageId: string, pastWindow: boolean) => {
      if (!selectedKey) {
        return
      }
      setActivityRows((current) => {
        const rows: Record<string, boolean> = { ...current[selectedKey] }
        if (rows[messageId] !== true) {
          rows[messageId] = true
        } else if (pastWindow) {
          rows[messageId] = false
        } else {
          delete rows[messageId]
        }
        return { ...current, [selectedKey]: rows }
      })
    },
    [selectedKey],
  )
  const toggleSelectedActivityFold = useCallback(
    (key: string, state: ActivityFoldState) => {
      if (!selectedKey) {
        return
      }
      setActivityFolds((current) => ({
        ...current,
        [selectedKey]: { ...current[selectedKey], [key]: state },
      }))
    },
    [selectedKey],
  )
  // The socket is bound once, so it reaches the restore through a ref.
  const restoreFailedPromptRef = useRef<
    (key: string, content: string, failedAt?: string) => void
  >(() => {})
  // Which failure each session has already had handed back, and when the
  // reader last submitted, so a stale one is not put back on top of it.
  const handledFailures = useRef(new Map<string, string>())
  const submissionsInFlight = useRef(new Set<string>())
  // Keep the session row through the response cleanup. The in-flight marker
  // is cleared as soon as the composer is restored, but a refresh can have
  // omitted the row before that cleanup runs.
  const submissionAnchors = useRef(new Set<string>())
  // Failures that could not be shown because newer text was in the way,
  // deferred until the composer is free to offer them.
  const unshownFailures = useRef(
    new Map<string, { content: string; stamp: string }>(),
  )
  // #1052: the failure whose copy the person emptied out of the box during a
  // hold. It is not put back for that failure; stamps are unique, so a renamed
  // one may be offered again.
  // Kept across a reload beside the other recovery records, one item per
  // session, so windows never write each other's.
  const [declinedAtLoad] = useState(readDeclinedFailures)
  const declinedFailures = useRef(declinedAtLoad)
  function storeDeclinedFailure(key: string, stamp?: string) {
    if (stamp === undefined) clearStored(declinedFailurePrefix + key)
    else writeStored(declinedFailurePrefix + key, stamp)
  }
  // Which draft was put in the composer by a recovery, and for which failure.
  // Survives a reload beside the draft itself, because after one the text is
  // all that is left and identical text is not proof of where it came from.
  const restoredDraftStamps = useRef<Record<string, string>>(
    readStoredOrder('agentic-remote:composer-draft-failures', {}),
  )
  // The exact text that was handed back, so an untouched recovery can be told
  // from one the reader has since edited.
  // Which uncertain failure the reader has already been warned about, so the
  // warning is repeated when the text comes back but not on every render.
  const warnedUncertain = useRef(new Map<string, string>())
  const restoredDraftContents = useRef<Record<string, string>>(
    readStoredOrder('agentic-remote:composer-draft-recovered', {}),
  )
  const composerRecoveryStorageDirty = useRef(false)
  const failedSubmissionBindings = useRef<Record<string, string>>(
    readStoredOrder('agentic-remote:composer-submission-failures', {}),
  )
  const acceptedSubmissionTokens = useRef(new Map<string, Set<string>>())
  // The history listener is bound once, so it reads the resolver through a ref
  // rather than closing over the first one.
  const followReplacementsRef = useRef<(key: string) => string>((key) => key)
  // Which refresh is the newest, so a slower one cannot land after it.
  // Ordered by when each was asked for, not by when it happened to answer: a
  // request that stalled on a paired node was otherwise treated as the newer
  // one simply because it finished last.
  const snapshotGeneration = useRef(0)
  const snapshotApplied = useRef(0)
  const computerRecordsSnapshotApplied = useRef(0)
  // The newest refresh that actually reached each computer.
  const computerSnapshotApplied = useRef(new Map<string, number>())
  // Computers whose sessions the most recent list actually reached. A computer
  // that answered before and cannot be reached now is saying nothing about a
  // session announced since, so absence is only news while it is in here.
  const authoritativeNow = useRef(new Map<string, number>())
  // The newest listing that has been applied at all. A computer is speaking
  // for itself only if it answered that one.
  const latestListing = useRef(0)
  // Sessions somebody said outright are gone, as opposed to ones a list did
  // not mention. Absence and removal are different things.
  const removedSessions = useRef(new Set<string>())
  // Tombstones that exist only because their computer was unpaired; pairing it again lifts them.
  const unpairedTombstones = useRef(new Map<string, Set<string>>())
  // Of those, the ones closed to reopen: coming back lifts their removal.
  const closedSessionKeys = useRef(new Set<string>())
  // One reorder at a time for a session, so a second drag does not take its
  // snapshot from a queue the server has not accepted yet.
  const reorderInFlight = useRef(new Map<string, Promise<void>>())
  const loadKnowledgeFolderRef = useRef<
    (rootId: string, path: string, generation?: number, throwOnError?: boolean) =>
      Promise<WorkspaceListing | undefined>
  >(async () => undefined)
  const selectKnowledgeRootRef = useRef<
    (rootId: string, fromRestore?: boolean) =>
      Promise<KnowledgeFolders | undefined>
  >(async () => undefined)
  // Replacements announced by a removal but not yet delivered by their upsert.
  // The fallback below must not treat one as a missing session and select
  // something unrelated in the gap.
  const pendingReplacements = useRef(new Set<string>())
  const pendingAttachmentReplacements = useRef(
    new Map<string, Set<string>>(),
  )
  // Lineage is carried in every snapshot, so a replacement is claimed once
  // rather than again on each refresh.
  const adoptedReplacements = useRef(new Set<string>())
  // What each claimed ancestor became, so a reader sitting on one can be taken
  // to it rather than to whatever happens to sort first.
  const replacedInto = useRef(new Map<string, string>())
  // The generation a root listing was last requested under, so a load
  // abandoned by a newer generation is retried instead of waited on.
  const knowledgeRootLoadGeneration = useRef(-1)
  // Captured before the first synchronisation, so a direct session link is not
  // erased by the address being rewritten while sessions are still loading.
  const initialUrlSelection = useRef(initialLocationSelection.current.selection)
  // Read once, before the page writes its own.
  const [tabAtStart] = useState(readTabMemory)
  const [addressOrigin] = useState(() =>
    initialUrlSelection.current ? readAddressOrigin(initialUrlSelection.current, tabAtStart) : undefined)
  // Which session the hub says was last opened in any browser, asked once as
  // the page starts. Unless the address asks for its session, the first choice
  // waits for it, but no longer than HUB_LAST_OPENED_WAIT_MS, so another
  // session is never shown first. `news` when it was opened in another browser
  // since this tab last knew.
  const hubLastOpened = useRef<{ settled: boolean; key?: string; news?: boolean }>({ settled: false })
  const hubLastOpenedRequest = useRef<Promise<LastOpenedSession | null>>(undefined)
  const [hubLastOpenedSettled, setHubLastOpenedSettled] = useState(false)
  // Whether the first choice is waiting for that answer.
  const initialChoiceWaiting = useRef(false)
  // Whether the session the address named has been remembered as opened.
  const addressOpenRemembered = useRef(false)
  // An open not remembered yet: its session is not listed yet, or the page is
  // out of sight. `shown` once the page has shown it.
  const pendingOpen = useRef<{ key: string; shown: boolean }>(undefined)
  // Whether the reader has yet to use what the page shows since it started or
  // came back: another browser may have opened another session meanwhile.
  const useDue = useRef(true)
  // The address the page started at, when it opened another session instead,
  // until that one is behind it for Back.
  const [addressAtStart] = useState(() => `${window.location.pathname}${window.location.search}`)
  const addressLeft = useRef<string>(undefined)
  const knowledgeRestoreStartedKey = useRef<string>(undefined)
  const applyKnowledgeScrollRef = useRef<(key: string) => void>(() => {})
  // Whether the next selection change is the user navigating (a new history
  // entry) or the app resolving one for them (the same entry, corrected).
  const historyIntentRef = useRef<'push' | 'replace'>('replace')
  const readerHistory = useRef<{ revision: number; steps: Array<{ computer: string; session: string }> }>({
    revision: 0,
    steps: [],
  })
  const [readerHistoryRevision, setReaderHistoryRevision] = useState(0)
  const appShortcutRef = useRef<(event: globalThis.KeyboardEvent) => void>(
    () => {},
  )
  const syncSelectionAddressRef = useRef<() => void>(() => {})
  // Restoring a session's panel reads the newest values without re-running
  // whenever the reader moves, which would fight the user's own navigation.
  const knowledgePositionsRef = useRef<Record<string, KnowledgePosition>>({})
  const restoreKnowledgeRef = useRef<
    (position: KnowledgePosition, key: string, sameViewOwner: boolean) => void
  >(() => {})
  // Toggling the panel must not send the tree back to the top, so its scroll
  // offset is kept across hides and session switches.
  const knowledgeTreeRef = useRef<HTMLDivElement>(null)
  const knowledgeScrollTops = useRef<Record<string, number>>({})
  // Set while a session's tree is still being rebuilt, so the saved offset is
  // applied to the new content instead of the tree that is going away.
  const knowledgePendingScrollKey = useRef<string>(undefined)
  // Where the reader was left, so the next visit reopens it instead of asking
  // for the folder again.
  // Persisting is held back until the remembered position has been applied, so
  // a slow or failed restore cannot erase it.
  const knowledgeHydrated = useRef(false)
  const restoredKnowledge = useRef(
    readStoredOrder<{ rootId?: string; path?: string; file?: string }>(
      'agentic-remote:knowledge-position',
      {},
    ),
  )
  const legacyKnowledgeAdopted = useRef(false)
  const openedFromLink = useRef(
    initialLocationSelection.current.selection !== undefined,
  )
  const restoredKnowledgeExpansion = useRef(
    readStoredOrder<Record<string, string[]>>(
      'agentic-remote:knowledge-expanded',
      {},
    ),
  )
  // The folder the breadcrumb and the remembered position follow. It is only
  // meaningful once that folder actually loaded.
  const knowledgeListing = knowledgeFolders[knowledgePath]?.listing
  const knowledgeRows = useMemo(
    () => knowledgeTreeRows(knowledgeFolders, expandedKnowledge),
    [expandedKnowledge, knowledgeFolders],
  )
  const [commands, setCommands] = useState<SlashCommand[]>([])
  // Which session the list above belongs to. It is fetched per session, so
  // until the new one has arrived the old one is still on hand -- and reading
  // it as though it described the session now open let a command only the
  // previous provider has be saved into this one's queue.
  const [commandsKey, setCommandsKey] = useState<string>()
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sessionLoadError, setSessionLoadError] = useState<string>()
  const [sessionLoadAttempt, setSessionLoadAttempt] = useState(0)
  const sessionLoadFailedRef = useRef(false)
  sessionLoadFailedRef.current = sessionLoadError !== undefined
  const sessionLoadErrorRef = useRef<string | undefined>(undefined)
  sessionLoadErrorRef.current = sessionLoadError
  // A no-answer error goes with the first load's banner that was hiding it, and
  // only then: a list that loads says nothing about the reads still failing.
  const clearSessionLoadError = () => {
    const hiding = sessionLoadErrorRef.current
    if (hiding !== undefined && isNoAnswerText(hiding)) setError(withoutNoAnswer)
    setSessionLoadError(undefined)
  }
  const [sending, setSending] = useState(false)
  // Messages the terminal took that its CLI has not logged yet, per session.
  const [pendingEchoes, setPendingEchoes] = useState<Record<string, PendingEcho[]>>({})
  const [cancelling, setCancelling] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [composerAttachments, setComposerAttachments] = useState<
    Record<string, ComposerAttachment[]>
  >(() => readComposerAttachments(composerDrafts))
  const [recording, setRecording] = useState(false)
  const [recordingAwake, setRecordingAwake] = useState(false)
  useKeepAwake(recordingAwake)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [permissionBusy, setPermissionBusy] = useState(false)
  const [userInputBusy, setUserInputBusy] = useState(false)
  // The waiting message the composer is currently rewriting, and the session
  // it belongs to. Held together because the composer follows the selection: a
  // bare id left the next session in edit mode, and Enter, Send and Escape all
  // acted on a message that was not in front of the reader.
  const [queueActionId, setQueueActionId] = useState<string>()
  // Keyed by session: the owning computer serializes lifecycle work per
  // session, so closing one never has to hold back another. The ref answers
  // a second click before React has rendered the first one.
  const [closingSessions, setClosingSessions] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const closingSessionsRef = useRef(new Set<string>())
  // The session whose Close is being confirmed.
  const [closeRequest, setCloseRequest] = useState<ManagedSession>()
  const recentlyClosed = useRecentlyClosed()
  const recentlyClosedRef = useRef(recentlyClosed)
  recentlyClosedRef.current = recentlyClosed
  const [recentlyClosedOpen, setRecentlyClosedOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const [reopening, setReopening] = useState(false)
  const [movingToTmux, setMovingToTmux] = useState(false)
  const [movingSessionFolder, setMovingSessionFolder] = useState(false)
  const [loadingTranscript, setLoadingTranscript] = useState(false)
  // The open session whose read has been answered and drawn, or '' with none
  // open: reading other sessions ahead waits for it, and does not start while
  // it could not be read.
  const [drawnSessionKey, setDrawnSessionKey] = useState<string>()
  // Whether that read came back as a window. A hub from before windows answers
  // with whole transcripts, and reading ahead there would bring long ones whole.
  const [windowedHub, setWindowedHub] = useState(false)
  const [eventSocketOpen, setEventSocketOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() => stayInSessionListRef.current && window.innerWidth <= 960)
  const [sidebarView, setSidebarView] = useState<'sessions' | 'knowledge'>('sessions')
  const sidebarRef = useRef<HTMLElement>(null)
  const sidebarScrimRef = useRef<HTMLButtonElement>(null)
  const phoneSessionsButtonRef = useRef<HTMLButtonElement>(null)
  const openSessionsButtonRef = useRef<HTMLButtonElement>(null)
  const phoneSessionsFocusPending = useRef(false)
  const [savedSidebarWidth, setSidebarWidth] = useState(readStoredSidebarWidth)
  const sidebarWidthDefault = v2Desktop ? 300 : SIDEBAR_WIDTH_DEFAULT
  const sidebarLimit = v2Desktop
    ? Math.min(SIDEBAR_WIDTH_MAX, viewportWidth - railWidth - ORACLE_CONVERSATION_WIDTH_MIN)
    : SIDEBAR_WIDTH_MAX
  const sidebarWidth = Math.min(savedSidebarWidth ?? sidebarWidthDefault, sidebarLimit)
  const [resizingSidebar, setResizingSidebar] = useState(false)
  const [newSessionOpen, setNewSessionOpen] = useState(false)
  const [forkRequest, setForkRequest] = useState<{ parent: ManagedSession; computer: ComputerSummary }>()
  // Each runs on its own once its dialog closes; one per parent from this browser.
  const [forkingSessions, setForkingSessions] = useState<ReadonlySet<string>>(() => new Set())
  const forkingSessionsRef = useRef(new Set<string>())
  // Kept for this page only, by the parent's session key.
  const [forkOutcomes, setForkOutcomes] = useState<Readonly<Record<string, ForkOutcome>>>({})
  const [pendingSessionCreations, setPendingSessionCreations] = useState<
    StartingSession[]
  >([])
  const pendingSessionCreationsRef = useRef(pendingSessionCreations)
  useLayoutEffect(() => {
    pendingSessionCreationsRef.current = pendingSessionCreations
  }, [pendingSessionCreations])
  // Messages sent to a session before it could take them: under its pending
  // id while it starts, then under its own key until each has been handed over.
  const [heldQueues, setHeldQueues] = useState<HeldQueues>({})
  const heldQueuesRef = useRef(heldQueues)
  // The last failed start, by its ID; where it is drawn decides whether it shows.
  const [sessionCreationError, setSessionCreationError] = useState<{ id: string, message: string }>()
  const clearSessionCreationError = (id: string) =>
    setSessionCreationError((current) => current?.id === id ? undefined : current)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const settingsOpener = useRef<HTMLElement | (() => HTMLElement | null) | null>(null)
  const settingsExitFocus = useRef<{ target: string; from: Element | null } | undefined>(undefined)
  const settingsUsedV2 = useRef(false)
  useLayoutEffect(() => {
    if (settingsOpen) {
      if (uiV2) settingsUsedV2.current = true
      settingsExitFocus.current = undefined
      return
    }
    settingsUsedV2.current = false
    const request = settingsExitFocus.current
    if (!request) return
    const { target, from } = request
    // Switching UI versions can remount Oracle's model button while Settings is open.
    const source = settingsOpener.current
    const getOpener = () => typeof source === 'function' ? source() : source
    const opener = getOpener()
    let frame = 0
    const stop = () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('focusin', onFocusIn)
    }
    const cancel = () => {
      if (settingsExitFocus.current === request) settingsExitFocus.current = undefined
      stop()
    }
    const focusMoved = () => document.activeElement !== from && document.activeElement !== document.body
    const onFocusIn = () => {
      if (focusMoved()) cancel()
    }
    document.addEventListener('focusin', onFocusIn)
    if (target === 'opener' && v2Phone && keyboardOpen && opener?.closest('.v2-phone-nav')) {
      return stop
    }
    const shell = opener?.closest('.app-shell') ?? document.querySelector('.app-shell')
    const legacyKnowledgeFallback = !uiV2 && drawerIsOverlay()
      ? '#knowledge-panel .knowledge-reader__back, #knowledge-panel .knowledge-panel__files'
      : ''
    const restoreFocus = () => {
      if (settingsExitFocus.current !== request) return
      if (focusMoved() || document.querySelector('[aria-modal="true"]')) {
        cancel()
        return
      }
      const candidates = target === 'opener'
        ? [getOpener(), ...Array.from(shell?.querySelectorAll<HTMLButtonElement>(
          [
            '.v2-phone-nav__action, .mobile-menu, .sidebar-settings__button, .shell-rail__entry[title="App settings"]',
            legacyKnowledgeFallback,
          ].filter(Boolean).join(', '),
        ) ?? []).filter((button) => !button.matches('.v2-phone-nav__action') || button.textContent?.trim() === 'Settings')]
        : target === 'read-later'
          ? [findReadLaterFocusTarget(sidebarRef.current, readLaterFocusRef.current)]
          : [shell?.querySelector<HTMLElement>(target)]
      for (const element of candidates) {
        if (!element?.isConnected || !element.getClientRects().length || element.closest('[inert]') ||
          (drawerIsOverlay() && element.closest('.sidebar:not(.sidebar--open)'))) continue
        if (getComputedStyle(element).visibility !== 'visible') {
          frame = requestAnimationFrame(restoreFocus)
          return
        }
        element.focus({ preventScroll: target !== 'read-later' })
        if (document.activeElement === element) {
          if (target === 'read-later') readLaterFocusRef.current = undefined
          break
        }
      }
      cancel()
    }
    // The opener can still have the Settings page's inherited visibility
    // until the browser paints the exposed workspace.
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(restoreFocus) })
    return stop
  }, [keyboardOpen, settingsOpen, uiV2, v2Phone])
  function requestSettingsExitFocus(target: string) {
    settingsExitFocus.current = { target, from: document.activeElement }
  }
  function requestSettingsSessionsFocus(fallback?: string) {
    const target = uiV2 && readLaterFocusRef.current !== undefined ? 'read-later' : fallback
    if (target) requestSettingsExitFocus(target)
  }
  function closeAppSettings() {
    if (settingsUsedV2.current) {
      if (sidebarView === 'sessions' && (!v2Phone || sidebarOpen)) requestSettingsSessionsFocus('opener')
      else requestSettingsExitFocus('opener')
    }
    setSettingsOpen(false)
  }
  const navigationWidth = sidebarWidth + railWidth
  // Read later returns to the list without a selection. In that case keep
  // Sessions reachable and let the panel use the empty conversation's space.
  const needsSpace = v2Desktop && panelMode === 'docked' && viewportWidth - navigationWidth < SPLIT_MIN
  const sessionsCollapsed = needsSpace && Boolean(selectedKey)
  // Decide both panes in one render. A pre-collapse ResizeObserver
  // measurement must not briefly remove a focused side-panel divider.
  const workspaceMode = needsSpace && !sessionsCollapsed ? 'expanded' : panelMode
  const sidebarResizeLimit = v2Desktop && panelMode === 'docked' && !needsSpace
    ? Math.min(sidebarLimit, viewportWidth - railWidth - SPLIT_MIN)
    : sidebarLimit
  const oracleDockReservedLeft =
    navigationWidth + (knowledgeMode === 'docked' ? READER_WIDTH_MIN : 0)
  const oracleDockAvailable =
    desktopLayout &&
    viewportWidth - oracleDockReservedLeft >=
      ORACLE_PANEL_WIDTH_MIN + ORACLE_CONVERSATION_WIDTH_MIN
  const effectiveOraclePlacement =
    v2Desktop || (oraclePlacement === 'docked' && oracleDockAvailable)
      ? 'docked'
      : 'overlay'
  const previousEffectiveOraclePlacement = useRef(effectiveOraclePlacement)
  const responsiveOracleFocusPending = useRef(false)
  useEffect(() => {
    const previousPlacement = previousEffectiveOraclePlacement.current
    previousEffectiveOraclePlacement.current = effectiveOraclePlacement
    if (
      !uiV2 &&
      previousPlacement === 'docked' &&
      effectiveOraclePlacement === 'overlay' &&
      oraclePlacement === 'docked' &&
      oracleOpen
    ) {
      responsiveOracleFocusPending.current = true
    }
    if (!oracleOpen || effectiveOraclePlacement === 'docked') {
      responsiveOracleFocusPending.current = false
      return
    }
    if (
      document.getElementById('oracle-panel')?.contains(document.activeElement)
    ) {
      responsiveOracleFocusPending.current = false
      return
    }
    const modalOwnsFocus = Boolean(
      document.querySelector(
        '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
      ),
    )
    if (
      responsiveOracleFocusPending.current &&
      !settingsOpen &&
      !modalOwnsFocus
    ) {
      responsiveOracleFocusPending.current = false
      setOracleFocusRequest((request) => request + 1)
    }
  }, [effectiveOraclePlacement, oracleOpen, oraclePlacement, settingsOpen, uiV2])
  // Where App settings opens: Oracle's model when opened from Oracle's panel.
  const [settingsSection, setSettingsSection] = useState<string>()
  const [statuslineOpen, setStatuslineOpen] = useState(false)
  const [backgroundTasksOpen, setBackgroundTasksOpen] = useState(false)
  // The dialog says its own failures; the app's error row is behind it.
  // The Background tasks dialog's own failure, with the session it belongs to.
  const [backgroundTasksError, setBackgroundTasksError] = useState<{ key: string; message: string }>()
  const [loadingBackgroundTasks, setLoadingBackgroundTasks] = useState(false)
  const [cancellingBackgroundTask, setCancellingBackgroundTask] =
    useState<{ ownerKey: string; taskId: string }>()
  const [mutedSessions, setMutedSessions] = useState<string[]>([])
  const mutedSessionsRef = useRef<string[]>([])
  const [mutingSession, setMutingSession] = useState(false)
  const [updateRegistration, setUpdateRegistration] =
    useState<ServiceWorkerRegistration>()
  const [updatingApp, setUpdatingApp] = useState(false)
  const [updateToastDismissed, setUpdateToastDismissed] = useState(false)
  useEffect(() => {
    if (!v2Phone || sidebarOpen) {
      phoneSessionsFocusPending.current = false
    } else if (!keyboardOpen && phoneSessionsFocusPending.current) {
      phoneSessionsFocusPending.current = false
      if (document.activeElement === document.body) {
        phoneSessionsButtonRef.current?.focus({ preventScroll: true })
      }
    }
  }, [keyboardOpen, sidebarOpen, v2Phone])
  const keyboardOpenRef = useRef(false)
  const keyboardFocusGapUntilRef = useRef(0)
  // Escape put the command menu away. Kept until what is being typed changes,
  // so the menu does not spring back on the next keystroke.
  const [commandMenuDismissed, setCommandMenuDismissed] = useState(false)
  const [shortcutOverrides, setShortcutOverrides] = useState<
    Partial<Record<ShortcutId, ShortcutBinding>>
  >(() => readStoredShortcuts())
  const [viewportFillsWindow, setViewportFillsWindow] = useState(() =>
    currentAppViewportGeometry(false).fillsWindow,
  )
  const [viewportFillsScreen, setViewportFillsScreen] = useState(() =>
    currentAppViewportGeometry(false).fillsScreen,
  )
  const [viewportHeight, setViewportHeight] = useState(() =>
    currentAppViewportGeometry(false).height,
  )
  const [viewportOffsetTop, setViewportOffsetTop] = useState(() =>
    currentAppViewportGeometry(false).offsetTop,
  )
  const viewportBaselineHeightRef = useRef(
    typeof window === 'undefined'
      ? 800
      : Math.max(
          window.innerHeight,
          window.visualViewport?.height || 0,
        ),
  )
  // The layout width the baseline was taken at; turning the phone changes it.
  const viewportBaselineWidthRef = useRef(
    typeof document === 'undefined' ? 0 : document.documentElement.clientWidth,
  )
  // Preferences that follow you to every device on this hub. This device's
  // copy renders at once; the hub's profile and other devices' changes
  // arrive through the client.
  const settingsProfile = useSyncExternalStore(
    settingsClient.subscribe,
    settingsClient.getState,
  )
  const profile = settingsProfile.values
  useEffect(() => {
    settingsClient.start()
    const reconnect = () => void settingsClient.sync()
    // Another tab changed the shared copy; null means storage was cleared.
    const otherTab = (event: StorageEvent) => {
      if (event.key === settingsProfileCacheKey || event.key === null) {
        settingsClient.refreshFromStorage()
      }
    }
    window.addEventListener('online', reconnect)
    window.addEventListener('storage', otherTab)
    return () => {
      window.removeEventListener('online', reconnect)
      window.removeEventListener('storage', otherTab)
      settingsClient.stop()
    }
  }, [settingsClient])
  const saveSetting = useCallback(
    <K extends SettingsProfileKey>(key: K, value: SettingsProfileValues[K] | null) => {
      try {
        settingsClient.set(key, value)
      } catch (caught) {
        setError(`Could not save ${settingNames[key].toLowerCase()}: ${
          caught instanceof Error ? caught.message : String(caught)
        }`)
      }
    },
    [settingsClient],
  )
  // Only the desktop UI v2 rail has an order to choose.
  const railOrderSetting = useMemo<RailOrderSettingProps | undefined>(() => v2Desktop ? {
    value: profile.railOrder,
    onChange: (order) => saveSetting('railOrder', order),
    onReset: () => saveSetting('railOrder', null),
    oracleOff: oracleIndicator.confirmedUnavailable === true,
  } : undefined, [oracleIndicator.confirmedUnavailable, profile.railOrder, saveSetting, v2Desktop])
  const statusline = useMemo<StatuslineSettings>(
    () => ({ ...defaultStatusline, ...profile.statusline }),
    [profile.statusline],
  )
  const statuslineRef = useRef(statusline)
  statuslineRef.current = statusline
  const setStatusline = useCallback(
    (next: StatuslineSettings | ((current: StatuslineSettings) => StatuslineSettings)) =>
      saveSetting('statusline', typeof next === 'function' ? next(statuslineRef.current) : next),
    [saveSetting],
  )
  const defaultRuntimes = useMemo<DefaultRuntimeSettings>(
    () => ({
      copilot: { ...emptyRuntimeSelection, ...profile.newSessionRuntimes?.copilot },
      claude: { ...emptyRuntimeSelection, ...profile.newSessionRuntimes?.claude },
    }),
    [profile.newSessionRuntimes],
  )
  const setDefaultRuntimes = useCallback(
    (next: DefaultRuntimeSettings) => saveSetting('newSessionRuntimes', next),
    [saveSetting],
  )
  const newSessionBackend: NewSessionBackendSetting =
    profile.newSessionBackend ?? 'terminal'
  const setNewSessionBackend = useCallback(
    (next: NewSessionBackendSetting) =>
      saveSetting('newSessionBackend', next === 'sdk' ? next : null),
    [saveSetting],
  )
  const defaultSessionFolders = useMemo<DefaultSessionFolders>(
    () => profile.newSessionFolders ?? {},
    [profile.newSessionFolders],
  )
  const setDefaultSessionFolders = useCallback(
    (next: DefaultSessionFolders) =>
      saveSetting('newSessionFolders', Object.keys(next).length ? next : null),
    [saveSetting],
  )
  // Oracle reads the New-session runtime from the hub's settings profile as
  // each session starts; a message carries only this device's computer and folders.
  const managerDefaults = useMemo<ManagerClientDefaults>(() => {
    const folders = Object.fromEntries(
      Object.entries(defaultSessionFolders).filter(([, folder]) => folder.trim()),
    )
    const local = computers.find((computer) => computer.isLocal)
    return {
      ...(local ? { computerId: local.id } : {}),
      ...(Object.keys(folders).length ? { folders } : {}),
    }
  }, [computers, defaultSessionFolders])
  const accentTheme: AccentTheme = profile.accent ?? 'agentic'
  const appearanceSetting: AppearanceSetting = profile.appearance ?? 'system'
  const prefersLight = useSyncExternalStore(subscribePrefersLight, prefersLightNow)
  const appearance: Appearance = resolveAppearance(profile.appearance, prefersLight)
  useLayoutEffect(() => {
    const root = document.documentElement
    if (!uiV2) {
      delete root.dataset.ui
      return
    }
    root.dataset.ui = 'v2'
    return () => { delete root.dataset.ui }
  }, [uiV2])
  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.dataset.appearance
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const previousColor = themeColor?.content
    root.dataset.appearance = appearance
    if (themeColor) themeColor.content = appearance === 'light' ? '#f5f7f9' : '#181d24'
    return () => {
      if (previous === undefined) delete root.dataset.appearance
      else root.dataset.appearance = previous
      if (themeColor && previousColor !== undefined) themeColor.content = previousColor
    }
  }, [appearance])
  const brandIcon = '/icon.svg'
  const [error, setError] = useState<string>()
  const signInExpired = useSyncExternalStore(subscribeHubSignIn, hubSignInExpired)
  // An open modal carries the notice itself.
  const modalOpen = useSyncExternalStore(
    subscribeDialogFrames,
    () => innermostDialogFrame() !== undefined,
  )
  const phoneOracleFocus = useRef(false)
  const composingField = useRef<EventTarget | null>(null)
  useLayoutEffect(() => {
    const measureDesktop = () => {
      // Replacing an editor or hiding its pane mid-composition cancels the
      // IME. Let the field finish before measuring the latest window width.
      if (uiV2 && composingField.current && composingField.current === document.activeElement) return
      const desktop = window.innerWidth > 960
      if (uiV2 && desktopLayout !== desktop && !settingsOpen && !modalOpen) {
        const oracleFocused = oracleControlRef.current?.prepareLayoutChange() === true
        if (oracleFocused) setClosedPanel(undefined)
        if (!desktop) {
          setOverlayOracleOpen(oracleFocused)
          const origin = document.activeElement
          // The phone layout drops the divider and the panel's tabs. Their
          // focus goes to the phone reader for Knowledge, or to the phone
          // bar's Oracle button.
          if (origin?.closest('.reader-resizer, #side-panel > .side-panel__header')) {
            if (knowledgeMode !== 'hidden') knowledgeFocusRequest.current = { opening: true, origin }
            else phoneOracleFocus.current = true
          } else if (knowledgeMode !== 'hidden' && origin?.closest('#knowledge-panel .sidebar-knowledge')) {
            // The file tree goes too. Its reader's Back to files, or Show
            // files, takes the focus.
            knowledgeFocusRequest.current = { opening: true, origin }
          }
        } else if (knowledgeMode !== 'hidden') {
          // The phone drawer's file tree moves into the side panel. The same
          // file or control there takes the focus: a file by its path, any
          // other control by its place in the tree's identical markup.
          const origin = document.activeElement
          const tree = origin instanceof HTMLElement ? origin.closest('.sidebar .sidebar-knowledge') : null
          if (origin instanceof HTMLElement && tree) {
            knowledgeTreeFocus.current = origin.dataset.knowledgePath !== undefined
              ? { path: origin.dataset.knowledgePath }
              : { steps: childSteps(tree, origin) }
          }
        }
      }
      setViewportWidth(window.innerWidth)
    }
    const finishComposition = (event: Event) => {
      if (event.target !== composingField.current) return
      composingField.current = null
      measureDesktop()
    }
    window.addEventListener('resize', measureDesktop)
    window.addEventListener('compositionend', finishComposition)
    window.addEventListener('focusout', finishComposition)
    return () => {
      window.removeEventListener('resize', measureDesktop)
      window.removeEventListener('compositionend', finishComposition)
      window.removeEventListener('focusout', finishComposition)
    }
  }, [desktopLayout, knowledgeMode, modalOpen, settingsOpen, uiV2])

  useLayoutEffect(() => {
    const toPhoneOracle = phoneOracleFocus.current
    phoneOracleFocus.current = false
    if (settingsOpen || modalOpen) return
    const active = document.activeElement
    if (sessionsCollapsed && active?.closest('.sidebar__body, .sidebar-resizer')) {
      sidebarRef.current?.querySelector<HTMLElement>('.v2-rail__primary [aria-label="Sessions"]')?.focus({ preventScroll: true })
    } else if (v2Phone && toPhoneOracle && active === document.body) {
      document.querySelector<HTMLElement>('.v2-phone-nav [aria-controls="oracle-panel"]')?.focus({ preventScroll: true })
    }
  }, [modalOpen, sessionsCollapsed, settingsOpen, v2Phone])
  useLayoutEffect(() => {
    const request = knowledgeTreeFocus.current
    if (!request || !v2Desktop) return
    knowledgeTreeFocus.current = undefined
    if (document.activeElement !== document.body) return
    const tree = document.querySelector('#knowledge-panel .sidebar-knowledge')
    if (!tree) return
    const target = request.path !== undefined
      ? tree.querySelector(`[data-knowledge-path="${CSS.escape(request.path)}"]`)
      : elementAtSteps(tree, request.steps ?? [])
    if (!(target instanceof HTMLElement)) return
    target.focus({ preventScroll: true })
    // The side panel's tree is shorter than the drawer: show what has focus.
    if (document.activeElement === target) target.scrollIntoView?.({ block: 'nearest' })
  }, [v2Desktop])
  useEffect(() => {
    // A refusal the gateway has stopped making is no longer an error.
    if (!signInExpired) {
      setError((current) => current === HUB_SIGN_IN_EXPIRED_MESSAGE ? undefined : current)
    }
  }, [signInExpired])
  // Computers this profile has not placed yet follow in pairing order, which
  // is derived here rather than written back: only a drag is a choice.
  const computerOrder = useMemo(() => {
    const ids = computers.map((computer) => computer.id)
    const saved: string[] = profile.computerOrder ?? []
    return [
      ...saved.filter((id) => ids.includes(id)),
      ...ids.filter((id) => !saved.includes(id)),
    ]
  }, [computers, profile.computerOrder])
  const [sessionOrder, setSessionOrder] = useState<Record<string, string[]>>(
    () => readStoredOrder('agentic-remote:session-order', {}),
  )
  // The hub owns the custom order. Until its first snapshot arrives the value
  // above is only what this browser last saw, so it is offered as a bootstrap
  // rather than written back. -1 means "nothing acknowledged yet", which keeps
  // revision 0 (an empty hub) from looking like a snapshot already applied.
  const [sessionOrderRevision, setSessionOrderRevision] = useState(-1)
  // Hidden sessions keep running; only the list leaves them out.
  const [hiddenSessionKeys, setHiddenSessionKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const acknowledgedHiddenKeysRef = useRef(hiddenSessionKeys)
  const [showHiddenSessions, setShowHiddenSessions] = useState(false)
  const [savingHiddenVisibility, setSavingHiddenVisibility] = useState(false)
  const savingHiddenVisibilityRef = useRef(false)
  const [hidingSessions, setHidingSessions] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const hidingSessionsRef = useRef(new Set<string>())
  // Unread is hub-owned as well. Each save in flight shows its outcome at
  // once and keeps the row's control busy until the hub answers.
  const [unreadSessionKeys, setUnreadSessionKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const unreadSessionKeysRef = useRef(unreadSessionKeys)
  const [unreadSaves, setUnreadSaves] = useState<ReadonlyMap<string, boolean>>(
    () => new Map(),
  )
  const unreadSavesRef = useRef(new Map<string, boolean>())
  // Looking at a session reads it, but the hub may only mark it unread after
  // you have already looked: its mark follows the session event that ended
  // the turn. So looking leaves an intent to read it, used up by the first
  // snapshot that shows it unread while it is still open, or soon dropped.
  const readIntentRef = useRef<{ key: string; until: number } | undefined>(undefined)
  // The open session you marked unread yourself, which stays unread until you
  // open it again or the app comes back into view.
  const unreadHoldRef = useRef<string | undefined>(undefined)
  const requestReadRef = useRef((_key: string) => {})
  const settleReadIntentRef = useRef(() => {})
  // While this browser clears or recovers a hidden session, sessions that
  // appear on its computer stay out of the list until the hub's snapshot says
  // whether they are hidden: a node that predates replacement links names the
  // successor only in its response. A clear and a recovery can overlap, so
  // each keeps its own hold.
  const [replacementHolds, setReplacementHolds] = useState<readonly {
    computerId: string
    known: ReadonlySet<string>
  }[]>([])
  const sessionOrderRef = useRef(sessionOrder)
  sessionOrderRef.current = sessionOrder
  const sessionOrderRevisionRef = useRef(sessionOrderRevision)
  sessionOrderRevisionRef.current = sessionOrderRevision
  // The last order the hub confirmed, which is what a refused drag returns to.
  const acknowledgedSessionOrderRef = useRef(sessionOrder)
  const applySessionOrderSnapshot = useCallback(
    (snapshot: SessionOrderSnapshot) => {
      // An older revision is a late delivery, not a correction.
      if (snapshot.revision < sessionOrderRevisionRef.current) return
      sessionOrderRevisionRef.current = snapshot.revision
      acknowledgedSessionOrderRef.current = snapshot.order
      setSessionOrderRevision(snapshot.revision)
      setSessionOrder(snapshot.order)
      // A hub that predates hiding sends neither field.
      const hidden = new Set(Array.isArray(snapshot.hidden) ? snapshot.hidden : [])
      acknowledgedHiddenKeysRef.current = hidden
      setHiddenSessionKeys(hidden)
      setShowHiddenSessions(snapshot.showHidden === true)
      // Nor unread: nothing is.
      const unread = new Set(Array.isArray(snapshot.unread) ? snapshot.unread : [])
      unreadSessionKeysRef.current = unread
      setUnreadSessionKeys(unread)
      setReadLaterReveal((current) => current && unread.has(current.key) &&
        hidden.has(current.key) === current.hidden ? current : undefined)
      // In the same update, so the session on screen never shows as unread.
      settleReadIntentRef.current()
    },
    [],
  )
  // Categories are hub-owned as well, in a revisioned snapshot of their own.
  const sessionCategoryListRef = useRef<readonly SessionCategory[]>([])
  const applyCategoryProjection = useCallback((categories: readonly SessionCategory[]) => {
    sessionCategoryListRef.current = categories
    // Retire the reveal on the first change, even if a later snapshot in
    // the same render batch puts the category back into its original state.
    setReadLaterReveal((current) => {
      if (!current) return current
      const category = sessionCategoryOf(categories, current.key)
      return category?.id === current.categoryId && category?.collapsed === current.categoryCollapsed
        ? current : undefined
    })
  }, [])
  const sessionCategories = useSessionCategories({
    onCategoriesChange: applyCategoryProjection,
    onError: (message) => {
      // The report is in the conversation, which a phone's drawer covers.
      setSidebarOpen(false)
      setError(message)
    },
  })
  // Both are stable; the refs let the event socket's effect reach them.
  const syncSessionCategoriesRef = useRef(sessionCategories.sync)
  const applySessionCategoriesRef = useRef(sessionCategories.apply)
  useEffect(() => {
    syncSessionCategoriesRef.current = sessionCategories.sync
    applySessionCategoriesRef.current = sessionCategories.apply
  }, [sessionCategories.apply, sessionCategories.sync])
  const [categoryDialog, setCategoryDialog] = useState<
    | { kind: 'create' }
    | { kind: 'rename' | 'delete'; categoryId: string }
  >()
  // Said to a screen reader once the hub has committed a move or a reorder.
  const [categoryAnnouncement, setCategoryAnnouncement] = useState('')
  // A fork's outcome has its own live region, so it and a category change can't replace each other.
  const [forkAnnouncement, setForkAnnouncement] = useState('')
  // A keyboard move the hub refused, reported in a notice that every layout
  // shows, the list staying open, until dismissed or a later change commits.
  const [refusedCategoryMove, setRefusedCategoryMove] = useState<RefusedCategoryMove>()
  // A session still being started, open in its place until it exists.
  const selectedStart = isPendingSessionKey(selectedKey)
    ? pendingSessionCreations.find((pending) => pending.id === selectedKey)
    : undefined
  // The sign-in, connection, error, refused-move, settings and update notices
  // share one bar in the shell's own layout: the panes lay out in the height it leaves,
  // so none of their controls, or the focus, is ever under it.
  const bottomNoticesRef = useRef<HTMLDivElement>(null)
  const noticeToast = updateRegistration && !updateToastDismissed
    ? 'update'
    : settingsNotice(settingsProfile) ? 'settings' : undefined
  const shownConnectionNotice = signInExpired ? undefined : connectionNotice
  // The notice names the cause; a load banner that got no answer then waits.
  const loadNoAnswer = sessionLoadError !== undefined && isNoAnswerText(sessionLoadError)
  // It is a cause of its own, so it asks the row's question without itself.
  // A no-answer load waits behind either notice; one refused in its own words still shows.
  const loadErrorShown = sessionLoadError && !(signInExpired && sessionLoadError === HUB_SIGN_IN_EXPIRED_MESSAGE)
    && !((signInExpired || shownConnectionNotice) && loadNoAnswer)
    ? sessionLoadError : undefined
  // A notice or the load banner already names the cause; a failed read then says only what failed.
  const connectionCauseShown = Boolean(signInExpired || shownConnectionNotice || loadNoAnswer)
  // A text is hidden only when it repeats the row: an expired sign-in, or a
  // read the hub never answered while the row names why. Any other refusal
  // says why.
  const repeatsNotice = (text: string) => (signInExpired && text === HUB_SIGN_IN_EXPIRED_MESSAGE)
    || (connectionCauseShown && (isNoAnswerText(text) || text === HUB_RECONNECTING_MESSAGE))
  const errorShown = error && !repeatsNotice(error) ? error : undefined
  // A read's own reason comes first; a lost socket's "reconnecting" fills in only without one.
  // Only the listing's own line is compared with the listing's own error.
  const ownRefreshMessage = refreshMessage && refreshMessage !== loadErrorShown && !repeatsNotice(refreshMessage)
    ? refreshMessage : undefined
  const freshnessMessage = ownRefreshMessage && ownRefreshMessage !== HUB_RECONNECTING_MESSAGE
    ? ownRefreshMessage
    : hubSocketLost && !connectionCauseShown ? HUB_RECONNECTING_MESSAGE : ownRefreshMessage
  // What covers the reader's workspace (it is inert then), and whether the
  // open conversation is really in view: no dialog or v2 Settings page is over
  // it, expanded Knowledge doesn't hide it, and on a phone neither the
  // Sessions drawer, Oracle nor Knowledge (each full screen there) is open.
  const workspaceCovered = phoneOracleOpen || (v2Phone && sidebarOpen) || (v2Desktop && settingsOpen)
  const conversationOnScreen = !workspaceCovered && !modalOpen && !(uiV2 && settingsOpen)
    && workspaceMode !== 'expanded'
    && !(!desktopLayout && (sidebarOpen || (oracleOpen && oracleIndicator.available) || workspaceMode !== 'hidden'))
  // A failed start, unless the new-session dialog or that start's own view on screen says it.
  // Once that start's own view has said it, it has been read.
  const creationViewShown = Boolean(sessionCreationError) && !newSessionOpen
    && selectedKey === sessionCreationError?.id && conversationOnScreen
  useEffect(() => {
    if (creationViewShown && sessionCreationError) clearSessionCreationError(sessionCreationError.id)
  }, [creationViewShown, sessionCreationError])
  const creationErrorShown = sessionCreationError && !newSessionOpen && !creationViewShown
    && !repeatsNotice(sessionCreationError.message)
    ? sessionCreationError.message
    : undefined
  // The start's own view, covered, keeps its copy quiet while the row says it.
  const creationRowStartId = creationErrorShown ? sessionCreationError?.id : undefined
  // With the phone keyboard open the bar waits, unless it holds an error and
  // the visible height still fits it under the message box.
  const errorsAboveKeyboard = keyboardOpen && viewportHeight >= KEYBOARD_ERROR_MIN_HEIGHT
    && Boolean(loadErrorShown || errorShown || creationErrorShown)
  // A token carries what the notice is about and its words, so one that
  // replaces another arrives too, even in the same words.
  const shownNotices = [
    signInExpired && 'sign-in',
    shownConnectionNotice && `connection ${shownConnectionNotice.kind}`,
    loadErrorShown && `load-error ${loadErrorShown}`,
    errorShown && `error ${errorShown}`,
    creationErrorShown && `creation-error ${sessionCreationError?.id} ${creationErrorShown}`,
    refusedCategoryMove && !signInExpired
      && `refused-move ${refusedCategoryMove.key} ${refusedCategoryMove.categoryId ?? ''} ${refusedCategoryMove.message}`,
    noticeToast,
  ].filter((notice): notice is string => Boolean(notice))
  const bottomNotices = shownNotices.length > 0
  const shownNoticesKey = JSON.stringify(shownNotices)
  const shownNoticesBefore = useRef<string[]>([])
  // A notice that arrives takes the row to its top, so a row scrolled down to
  // a later one shows it, unless the focus is in the row: then that stays in
  // sight, though the new notice pushes it down. One that goes moves nothing.
  useLayoutEffect(() => {
    const before = shownNoticesBefore.current
    const notices = JSON.parse(shownNoticesKey) as string[]
    shownNoticesBefore.current = notices
    const bar = bottomNoticesRef.current
    if (!bar || !notices.some((notice) => !before.includes(notice))) return
    const focused = document.activeElement
    if (focused && bar.contains(focused)) focused.scrollIntoView?.({ block: 'nearest' })
    else bar.scrollTop = 0
  }, [shownNoticesKey])
  const [bottomNoticeHeight, setBottomNoticeHeight] = useState(0)
  useLayoutEffect(() => {
    const bar = bottomNotices ? bottomNoticesRef.current : null
    if (!bar) {
      setBottomNoticeHeight(0)
      return
    }
    const measure = () => setBottomNoticeHeight(Math.ceil(bar.getBoundingClientRect().height))
    measure()
    // A short v2 window hides the status row for the bar (ui/v2/composer.css).
    const conversation = bar.closest('.app-shell')?.querySelector<HTMLElement>('.conversation')
    const stopKeepingFocus = conversation ? keepStatusRowFocus(conversation) : undefined
    if (typeof ResizeObserver !== 'function') return stopKeepingFocus
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      stopKeepingFocus?.()
    }
  }, [bottomNotices])
  const sessionSort: SessionSort = profile.sessionSort ?? 'custom'
  const [sessionQuery, setSessionQuery] = useState(initialSessionNavigation.current.query)
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>(
    initialSessionNavigation.current.filter,
  )
  useEffect(() => {
    writeStored(SESSION_NAVIGATION_STORAGE_KEY, JSON.stringify({
      query: sessionQuery,
      filter: sessionFilter,
    }))
  }, [sessionFilter, sessionQuery])
  const refreshAuthoritative = useCallback(() => {
    void authoritativeRefreshRef.current().catch(() => undefined)
  }, [])
  const timelineRef = useRef<HTMLDivElement>(null)
  const timelineWatch = useRef<ScrollBoxWatch>(undefined)
  const bottomRef = useRef<HTMLDivElement>(null)
  const autoScrollRef = useRef(true)
  const [followingLatest, setFollowingLatest] = useState(true)
  const autoScrollSessionRef = useRef<string | undefined>(undefined)
  // The open session's question or permission, and whether a follow frame
  // has brought it into view yet. Only that frame marks it shown, so a frame
  // cancelled before it runs leaves the reveal due (#1091).
  const requiredActionRef = useRef<
    { sessionKey: string | undefined; actionId: string; shown: boolean } | undefined
  >(undefined)
  // Where a reveal of a question or permission left the view for a reader who
  // was not following. A scroll read there is the reveal's own, not the
  // reader returning to the end.
  const revealedScrollTopRef = useRef<number | undefined>(undefined)
  // Where the view last put the timeline's end. A scroll read there is the
  // content moving under a reader who stayed put, not the reader leaving.
  const pinnedScrollTopRef = useRef<number | undefined>(undefined)
  // Where its end was when it last was in view, or near enough to follow.
  const timelineEndRef = useRef(0)
  // Expanding a long sent message is the reader going somewhere, as a scroll
  // up would be: the view stops following the end until they return to it.
  const pauseFollowing = useCallback(() => {
    autoScrollRef.current = false
    pinnedScrollTopRef.current = undefined
    setFollowingLatest(false)
  }, [])
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)
  const attachmentQueueRef = useRef<Promise<void> | undefined>(undefined)
  // Attachment work with no composer row yet: a file being fingerprinted or
  // waiting its turn, or audio being transcribed. A queued edit's baseline is
  // the rows, so whatever this work adds during a rewrite is discarded with it.
  const pendingAttachmentIntakeRef = useRef(0)
  const composerAttachmentsRef = useRef<
    Record<string, ComposerAttachment[]>
  >(composerAttachments)
  const attachmentFilesRef = useRef(
    new Map<string, Set<File>>(),
  )
  const clipboardPasteBatchesRef = useRef(
    new Map<string, { at: number; fingerprints: Set<string> }>(),
  )
  const attachmentTargetWaitersRef = useRef(
    new Map<
      string,
      Set<(target: ManagedSession | undefined) => void>
    >(),
  )
  const mediaRecorderRef = useRef<MediaRecorder | undefined>(undefined)
  const recordingStartupRef = useRef<{ cancelled: boolean } | undefined>(undefined)
  const recordingMicrophoneRef = useRef<OpenMicrophone | undefined>(undefined)
  const recordingChunksRef = useRef<Blob[]>([])
  const recordingKeptRef = useRef<KeptAudio | undefined>(undefined)
  const recordingSessionRef = useRef<ManagedSession | undefined>(undefined)
  const recordingIntakeSequenceRef = useRef(0)
  const recordingTimerRef = useRef<number | undefined>(undefined)
  const recordingStartedAtRef = useRef(0)
  const discardRecordingRef = useRef(false)
  // The session live dictation writes into: the one it started in, wherever
  // the reader is when its final text arrives.
  const [dictationTarget, setDictationTarget] = useState<string>()
  const dictationTargetRef = useRef<string | undefined>(undefined)
  const dictationStatusRef = useRef<string>('idle')
  // Enter, Send or Queue while listening stops dictation; its final words are
  // then sent, queued, or saved back into the queued message being rewritten,
  // from the session they were dictated into.
  const dictationSendRef = useRef<DeferredDictationSend | undefined>(undefined)
  const [dictationSend, setDictationSend] = useState<DeferredDictationSend>()
  const liveDictation = useLiveDictation({
    measureListeningLevel: uiV2,
    textarea: () => composerRef.current,
    getDraft: () => {
      const key = dictationTargetRef.current
      return key
        ? composerInputValue(composerDraftsRef.current[followReplacementsRef.current(key)]?.text || '')
        : ''
    },
    setDraft: (draft, selection) => {
      const key = dictationTargetRef.current
      return key ? storeDictatedDraft(key, draft, selection) : undefined
    },
    origin: () => recordingOrigin(dictationTargetRef.current!),
    startFallback: (owner) => void startRecording(owner),
    announce: (message) => announceCategory(message),
    onError: (message) => setError(message),
    onEnd: (outcome) => {
      dictationTargetRef.current = undefined
      setDictationTarget(undefined)
      const pending = dictationSendRef.current
      dictationSendRef.current = undefined
      if (!pending) return
      if (outcome === 'finished') setDictationSend(pending)
      else announceCategory('Not sent: dictation did not finish')
    },
  })
  const selectedRef = useRef<ManagedSession | undefined>(undefined)
  const eventSequenceRef = useRef(currentSessionEventSequence())
  const backgroundTaskSnapshotsRef = useRef(backgroundTaskSnapshots)
  const computersRef = useRef(computers)
  // The sessions as last committed, so reconciliation can be worked out
  // without depending on a state updater having already run.
  const sessionsRef = useRef(sessions)
  // What each session's composer holds, readable from a request that has
  // already been sent. The state a callback closed over is the state as it was
  // when the callback was made, which is exactly the wrong answer for "has
  // this changed since?".
  const backgroundTasksOpenRef = useRef(backgroundTasksOpen)
  const selectedKeyStateRef = useRef(selectedKey)
  const pendingSessionCreationIdRef = useRef(0)
  // Creations on one computer are sent one after another. Their computer seats
  // each session as it is stored, so this is what lets every one finish in the
  // place its pending row was drawn. There is deliberately no timeout: going
  // ahead early would let a later creation take an earlier row's place, and a
  // creation that never answers is already showing as stuck on that computer.
  const sessionCreationQueues = useRef(new Map<string, Promise<void>>())
  // What each session being started sends, and sends again on Try again.
  const sessionStartRequests = useRef(new Map<string, {
    pairing: CapturedPairing
    request: SessionStartRequest
    /** Every attempt's, so one whose answer was lost is found again rather than made twice. */
    launchId?: string
    /** What follows once it exists, such as putting it in a category. */
    started?: (session: ManagedSession) => void
    /** What was open before it, for Discard to go back to. */
    previousKey?: string
    inFlight: boolean
    retired?: boolean
  }>())
  const newSessionOpenRef = useRef(false)
  const backgroundTaskRequestsRef = useRef(new Map<string, { work: Promise<void>; reportFailure: boolean; asked: boolean }>())
  // Set from the page returning until the hub answers; see the hub event effect.
  const resumeRecoveringRef = useRef(false)
  // A refresh queued behind a running read, and whether the dialog asked for it.
  const queuedBackgroundTaskRefreshesRef = useRef(new Map<string, boolean>())
  const backgroundTaskEventSequenceRef = useRef(new Map<string, number>())
  const sessionEventSequenceRef = useRef(new Map<string, number>())

  // Silence changes on its own schedule: counting every session event would
  // treat an ordinary status update as one, and discard the answer's own
  // sessions for no reason. Only what actually moves a mute is counted.
  const muteRevisionRef = useRef(0)
  const muteSessionRevisionRef = useRef(new Map<string, number>())
  const recordMuteChange = useCallback((...keys: string[]) => {
    muteRevisionRef.current += 1
    for (const key of keys) {
      muteSessionRevisionRef.current.set(key, muteRevisionRef.current)
    }
  }, [])

  // A settings answer describes the world as it was when the request went out.
  // A session whose silence changed in the meantime is described more recently
  // by that change than by the answer, so the answer does not get to speak for
  // it: a clear moves the mute to a replacement it has never heard of.
  useEffect(() => {
    mutedSessionsRef.current = mutedSessions
  }, [mutedSessions])

  /**
   * Follows a clear this client never saw announced.
   *
   * Clearing is announced as a removal and an arrival, and a client that is
   * asleep or offline receives neither: it simply comes back to a session it
   * does not recognise. The replacement carries what it replaced, so what the
   * old session was holding is claimed from the snapshot alone instead of
   * being stranded under an id that is gone.
   */
  /**
   * Follows a session key through every clear it has been through.
   *
   * Clears chain: a session cleared twice leaves a link from the first id to
   * the second and from the second to the third, and a browser that was away
   * is holding the first. Answering with the next step alone opens a session
   * that is itself gone.
   */
  const followReplacements = useCallback((key: string) => {
    const seen = new Set<string>()
    let current = key
    while (!seen.has(current)) {
      seen.add(current)
      const next = replacedInto.current.get(current)
      if (!next) {
        break
      }
      current = next
    }
    return current
  }, [])

  /** Writes an open to this browser and, without waiting, to the hub. */
  const recordOpenedSession = useCallback((key: string) => {
    const separator = key.indexOf(':')
    if (separator < 0) {
      return
    }
    const computerId = key.slice(0, separator)
    const sessionId = key.slice(separator + 1)
    // Counted across this browser's tabs, which share the storage.
    const last = readStoredLastOpened()?.open
    const open = { browser: last?.browser ?? newDeviceId(), count: (last?.count ?? 0) + 1 }
    useDue.current = false
    writeStored(LAST_OPENED_STORAGE_KEY, JSON.stringify({
      computerId, sessionId, openedAt: new Date().toISOString(), open,
    }))
    void Promise.resolve()
      .then(() => saveLastOpenedSession(computerId, sessionId, open))
      .then((saved) => rememberInTab({ knownOpen: openName(saved) }))
      .catch((caught: unknown) => {
        console.warn('Unable to remember the opened session on the hub:', caught)
      })
  }, [])

  /**
   * Records the pending open once the page shows its session, listed, while
   * in view, and drops it once the page shows another: a link or Back entry
   * naming a session that is gone falls back to one the reader never opened.
   */
  const settlePendingOpen = useCallback(
    (shown: string | undefined, listed: readonly ManagedSession[]) => {
      const pending = pendingOpen.current
      if (!pending) {
        return
      }
      if (shown !== pending.key) {
        if (pending.shown) {
          pendingOpen.current = undefined
        }
        return
      }
      pending.shown = true
      if (
        document.visibilityState !== 'visible' ||
        !listed.some((session) => sessionKey(session) === pending.key)
      ) {
        return
      }
      pendingOpen.current = undefined
      recordOpenedSession(pending.key)
    },
    [recordOpenedSession],
  )

  /**
   * Remembers a session the reader opened, in this browser and on the hub, for
   * the next page started without one in its address. Only a listed session
   * counts, and only once the page is in view: a tab restored in the
   * background has opened nothing. Neither write may hold up or fail what the
   * reader is doing.
   */
  const rememberOpenedSession = useCallback((key: string) => {
    if (
      document.visibilityState === 'visible' &&
      sessionsRef.current.some((session) => sessionKey(session) === key)
    ) {
      pendingOpen.current = undefined
      recordOpenedSession(key)
      return
    }
    pendingOpen.current = { key, shown: false }
  }, [recordOpenedSession])

  /**
   * Opens what the address asked for, if nothing is open yet, and otherwise
   * the session last opened (`lastOpenedKey`).
   *
   * Startup and the socket's own refresh race, and either can be the one that
   * lands first, so both have to be able to honour a link.
   */
  const applyInitialSelection = useCallback(
    (loaded: ManagedSession[], answeredFor?: Set<string>) => {
      if (stayInSessionListRef.current) return
      const requestedKey = initialUrlSelection.current
        ? followReplacementsRef.current(initialUrlSelection.current)
        : undefined
      const requested = loaded.find(
        (session) => sessionKey(session) === requestedKey,
      )
      // A computer that did not answer has said nothing about the session the
      // address names. Falling through to whatever sorted first took the
      // reader somewhere they never asked for, and the replacement arriving
      // later only redirects a reader still sitting on the ancestor.
      const unanswered =
        requestedKey !== undefined &&
        answeredFor !== undefined &&
        !answeredFor.has(requestedKey.slice(0, requestedKey.indexOf(':')))
      // One the page was only left on gives way to a session opened since.
      if (requestedKey && (addressOrigin === 'left' || addressOrigin === 'typed')) {
        if (!hubLastOpened.current.settled) {
          initialChoiceWaiting.current = true
          return
        }
        const { key, news } = hubLastOpened.current
        const lastOpened = [key, readStoredLastOpened()?.key]
          .map((opened) => opened && followReplacementsRef.current(opened))
        const since = lastOpenedKey(loaded, closingSessionsRef.current, answeredFor,
          addressOrigin === 'typed' || news
            ? [lastOpened[0], requestedKey, lastOpened[1]]
            : [requestedKey, ...lastOpened])
        if (since && since !== requestedKey) {
          initialChoiceWaiting.current = false
          if (requested && !selectedKeyStateRef.current) addressLeft.current = addressAtStart
          setSelectedKey((current) => current || since)
          return
        }
      }
      const named = requested
        ? sessionKey(requested)
        : requestedKey &&
            (pendingReplacements.current.has(requestedKey) || unanswered)
          ? requestedKey
          : undefined
      if (named) {
        initialChoiceWaiting.current = false
        setSelectedKey((current) => current || named)
        // Opened by a link or a notification, unless the reader is already
        // somewhere else.
        if (
          requested &&
          addressOrigin === 'asked' &&
          !addressOpenRemembered.current &&
          (selectedKeyStateRef.current ?? named) === named
        ) {
          addressOpenRemembered.current = true
          rememberOpenedSession(named)
        }
        return
      }
      if (!hubLastOpened.current.settled) {
        initialChoiceWaiting.current = true
        return
      }
      initialChoiceWaiting.current = false
      const lastOpened = [hubLastOpened.current.key, readStoredLastOpened()?.key]
        .map((key) => key && followReplacementsRef.current(key))
      setSelectedKey(
        (current) =>
          current ||
          // Else the first listed, which is the most recently active.
          (lastOpenedKey(loaded, closingSessionsRef.current, answeredFor, lastOpened) ??
            fallbackSessionKey(loaded, closingSessionsRef.current)),
      )
    },
    [addressAtStart, addressOrigin, rememberOpenedSession],
  )

  // Asked once per page, and waited for no longer than HUB_LAST_OPENED_WAIT_MS:
  // an answer that comes later is still used if the list has not come yet.
  useEffect(() => {
    let active = true
    hubLastOpenedRequest.current ??= Promise.resolve()
      .then(() => fetchLastOpenedSession())
      .catch((caught: unknown) => {
        console.warn('Unable to read the last opened session from the hub:', caught)
        return null
      })
    const settle = () => {
      if (active && !hubLastOpened.current.settled) {
        hubLastOpened.current.settled = true
        setHubLastOpenedSettled(true)
      }
    }
    const timer = window.setTimeout(settle, HUB_LAST_OPENED_WAIT_MS)
    void hubLastOpenedRequest.current.then((lastOpened) => {
      if (!active) {
        return
      }
      if (lastOpened) {
        const key = sessionKey({ computerId: lastOpened.computerId, id: lastOpened.sessionId })
        const openedHere = Boolean(lastOpened.open) &&
          lastOpened.open?.browser === readStoredLastOpened()?.open?.browser
        hubLastOpened.current.key = key
        hubLastOpened.current.news = !openedHere && tabAtStart.knownOpen !== openName(lastOpened)
        // One that comes after the page has chosen is news to its next start.
        if (!selectedKeyStateRef.current) rememberInTab({ knownOpen: openName(lastOpened) })
      }
      settle()
    })
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [tabAtStart])

  // A first choice that waited is made from what is listed now, and from the
  // computers that answered the newest list: sessions may have come or gone
  // while it waited.
  useEffect(() => {
    if (!hubLastOpenedSettled || !initialChoiceWaiting.current) {
      return
    }
    applyInitialSelection(
      sessionsRef.current,
      new Set(
        [...authoritativeNow.current]
          .filter(([, listing]) => listing >= latestListing.current)
          .map(([computerId]) => computerId),
      ),
    )
  }, [applyInitialSelection, hubLastOpenedSettled])

  useEffect(() => {
    settlePendingOpen(selectedKey, sessions)
  }, [selectedKey, sessions, settlePendingOpen])

  // The conversation shown counts as opened once the reader uses it. A
  // shortcut may be the one that closes the page; sending is one as well.
  useEffect(() => {
    const back = () => { useDue.current = true }
    const used = (event: Event) => {
      const key = selectedKeyStateRef.current
      if (!useDue.current || !key || document.visibilityState !== 'visible') return
      if (event instanceof KeyboardEvent && event.key !== 'Enter' &&
        (event.metaKey || event.ctrlKey || event.altKey || event.key === 'Shift')) return
      if (event.target !== document.body &&
        !(event.target instanceof Element && event.target.closest('.timeline, .composer-area'))) return
      if (sessionsRef.current.some((session) => sessionKey(session) === key)) rememberOpenedSession(key)
    }
    // A press is all a drag of the scrollbar sends.
    const uses = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const
    for (const type of uses) window.addEventListener(type, used, { passive: true })
    window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', back)
    return () => {
      for (const type of uses) window.removeEventListener(type, used)
      window.removeEventListener('focus', back)
      document.removeEventListener('visibilitychange', back)
    }
  }, [rememberOpenedSession])

  // Puts the session the address named behind the one opened instead, for
  // Back, at the reader's first press or key: Chrome's Back passes over an
  // entry a page adds to before the reader has done anything in it. A press on
  // something redrawn under it ends without a click. For a reader who acts
  // before the address changes, the change itself is the new entry.
  useEffect(() => {
    const step = () => {
      const left = addressLeft.current
      const shown = `${window.location.pathname}${window.location.search}`
      // Escape is no act to the browser: Back would still pass the entry over.
      if (!left || shown === left || navigator.userActivation?.hasBeenActive === false) return
      addressLeft.current = undefined
      window.history.replaceState({}, '', left)
      window.history.pushState({}, '', shown)
    }
    const acts = ['pointerup', 'click', 'keydown'] as const
    for (const type of acts) window.addEventListener(type, step, true)
    return () => {
      for (const type of acts) window.removeEventListener(type, step, true)
    }
  }, [])

  useEffect(() => {
    const away = () => {
      if (document.visibilityState === 'hidden') rememberInTab({ hiddenAt: Date.now() })
    }
    const leave = () => rememberInTab({ hiddenAt: Date.now() })
    document.addEventListener('visibilitychange', away)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', away)
      window.removeEventListener('pagehide', leave)
    }
  }, [])

  useEffect(() => {
    const seen = () => settlePendingOpen(selectedKeyStateRef.current, sessionsRef.current)
    document.addEventListener('visibilitychange', seen)
    return () => document.removeEventListener('visibilitychange', seen)
  }, [settlePendingOpen])

  /**
   * Records what a session says it replaced, and nothing else.
   *
   * A list rejects sessions that changed while it was in flight, because it
   * cannot speak for them. Their ancestry is not an opinion about the present
   * though -- a session names what it replaced for good -- and dropping it
   * with the rest of the record left a deep link to an ancestor with no way to
   * reach the replacement, so it opened an unrelated session instead.
   *
   * Only the links are taken. Moving state across is a claim about what is
   * current, and that is what the rejection was about.
   */
  const recordReplacementLinks = useCallback((loaded: ManagedSession[]) => {
    for (const session of loaded) {
      const replacement = sessionKey(session)
      for (const ancestorId of [
        ...(session.replacedSessionIds || []),
      ].reverse()) {
        const ancestor = sessionKey({
          computerId: session.computerId,
          id: ancestorId,
        })
        if (!replacedInto.current.has(ancestor)) {
          replacedInto.current.set(ancestor, replacement)
        }
        // The address is read once the list has been applied, and a link to a
        // session that has since been cleared should open what it became.
        if (initialUrlSelection.current === ancestor) {
          initialUrlSelection.current = followReplacementsRef.current(ancestor)
        }
        setLocationKnowledgeTarget((current) =>
          current?.key === ancestor
            ? { ...current, key: followReplacementsRef.current(ancestor) }
            : current,
        )
      }
    }
  }, [])

  const claimReplacedSessions = useCallback((loaded: ManagedSession[]) => {    for (const session of loaded) {
      const replacement = sessionKey(session)
      const migratedAttachmentIds = new Set<string>()
      // Newest first. Each ancestor only fills what the replacement does not
      // already have, so the most recent one has to be offered first or an
      // older ancestor takes the place it should have had.
      for (const ancestorId of [...(session.replacedSessionIds || [])].reverse()) {
        const ancestor = sessionKey({
          computerId: session.computerId,
          id: ancestorId,
        })
        // The link is recorded every time. Only moving state across is once:
        // a second pass would overwrite the replacement's own newer state with
        // what the ancestor had, while the link is still needed to answer a
        // later Back or deep link to the session that is gone.
        replacedInto.current.set(ancestor, replacement)
        for (const attachment of composerAttachmentsRef.current[replacement] || []) {
          if (attachment.migratedFrom === ancestor) {
            migratedAttachmentIds.add(attachment.id)
          }
        }
        if (!adoptedReplacements.current.has(ancestor)) {
          adoptedReplacements.current.add(ancestor)
          for (const attachment of composerAttachmentsRef.current[ancestor] || []) {
            migratedAttachmentIds.add(attachment.id)
          }
          migrateSessionStateRef.current(ancestor, replacement)
        }
        setSelectedKey((current) =>
          current === ancestor ? replacement : current,
        )
        // A link to a session that has since been cleared should open what it
        // became. Nothing is selected yet on the first load, so the address
        // the loader is about to read is what has to follow the lineage.
        if (initialUrlSelection.current === ancestor) {
          initialUrlSelection.current = replacement
        }
        setLocationKnowledgeTarget((current) =>
          current?.key === ancestor ? { ...current, key: replacement } : current,
        )
      }
      if (session.replacedSessionIds?.length) {
        rebindAttachments(replacement, session)
        const pendingCleanup =
          pendingAttachmentReplacements.current.get(replacement)
        pendingAttachmentReplacements.current.delete(replacement)
        for (const id of pendingCleanup || []) {
          migratedAttachmentIds.add(id)
        }
        if (!session.recovery && migratedAttachmentIds.size > 0) {
          discardAttachmentsById(migratedAttachmentIds)
        }
      }
      settleAttachmentTargetWaiters(
        replacement,
        session.recovery ? session : undefined,
      )
    }
  }, [])

  const applyMutedSessions = useCallback(
    (incoming: string[], startedAtRevision: number) => {
      setMutedSessions((current) => {
        const reconciled = new Set(incoming)
        for (const key of new Set([...current, ...reconciled])) {
          if (
            (muteSessionRevisionRef.current.get(key) || 0) <= startedAtRevision
          ) {
            continue
          }
          if (current.includes(key)) {
            reconciled.add(key)
          } else {
            reconciled.delete(key)
          }
        }
        return [...reconciled]
      })
    },
    [],
  )
  // Advanced only when a computer is removed, which does speak for its
  // sessions. Ordinary status changes are tracked separately.
  const computerEventSequenceRef = useRef(new Map<string, number>())
  const computerRecordSequenceRef = useRef(new Map<string, number>())
  const retiredPairings = useRef(new Map<string, Set<string>>())
  const upsertSession = useCallback((current: ManagedSession[], incoming: ManagedSession) => {
    const key = sessionKey(incoming)
    const startedAt = sessionResponseStartedAt(incoming)
    const lastEventAt = sessionEventSequenceRef.current.get(key) || 0
    if (
      startedAt !== undefined &&
      (((computerEventSequenceRef.current.get(incoming.computerId) || 0) > startedAt) ||
        (lastEventAt > startedAt && removedSessions.current.has(key)))
    ) return current
    return upsertSessionSnapshot(current, incoming, lastEventAt)
  }, [])
  // Earlier messages the selected session holds none of yet, a page at a time.
  const [earlierLoads, setEarlierLoads] = useState<Readonly<Record<string, 'loading' | 'failed'>>>({})
  const earlierLoadsRef = useRef(new Set<string>())
  const loadEarlierMessages = useCallback(() => {
    const session = selectedRef.current
    const first = session?.messages[0]
    const start = session?.messagesStart ?? 0
    if (!session || !first || start <= 0) return
    const key = sessionKey(session)
    if (earlierLoadsRef.current.has(key)) return
    earlierLoadsRef.current.add(key)
    const settle = (state?: 'failed') => {
      earlierLoadsRef.current.delete(key)
      setEarlierLoads((current) => {
        const { [key]: _settled, ...rest } = current
        return state ? { ...rest, [key]: state } : rest
      })
    }
    setEarlierLoads((current) => ({ ...current, [key]: 'loading' }))
    void readSessionMessages(session.computerId, session.id, {
      before: start, beforeId: first.id, limit: TRANSCRIPT_WINDOW,
    }).then((page) => {
      // Dropped, not spliced, when the session no longer starts where the
      // page was asked for: a fresh window arrived meanwhile.
      const prepend = (current: ManagedSession[]) => current.map((entry) =>
        sessionKey(entry) === key ? prependTranscriptPage(entry, page, first.id) ?? entry : entry)
      sessionsRef.current = prepend(sessionsRef.current)
      setSessions(prepend)
      settle()
    }, async (caught: unknown) => {
      if (!(caught instanceof SubmissionError && caught.statusCode === 409)) {
        settle('failed')
        return
      }
      // The transcript changed where the page would have joined it -- it was
      // rebuilt from its log -- so a fresh window is read instead.
      try {
        const fresh = await getSession(session.computerId, session.id, undefined, { passive: true })
        setSessions((current) => upsertSession(current, fresh))
        settle()
      } catch {
        settle('failed')
      }
    })
  }, [upsertSession])
  const currentSessionResponse = useCallback((incoming: ManagedSession) =>
    projectSessionResponse(
      incoming,
      sessionsRef.current.find((entry) => sessionKey(entry) === sessionKey(incoming)),
      sessionEventSequenceRef.current.get(sessionKey(incoming)) || 0,
    ), [])
  const sidebarResizeRef = useRef<
    | { pointerId: number; startX: number; startWidth: number; width: number }
    | undefined
  >(undefined)

  function commitSidebarWidth(width: number) {
    const next = Math.min(clampSidebarWidth(width), sidebarResizeLimit)
    setSidebarWidth(next)
    writeStored(SIDEBAR_WIDTH_KEY, String(next))
  }

  function resetSidebarWidth() {
    if (v2Desktop) {
      setSidebarWidth(undefined)
      clearStored(SIDEBAR_WIDTH_KEY)
    } else {
      commitSidebarWidth(SIDEBAR_WIDTH_DEFAULT)
    }
  }

  function sidebarResizeStart(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault()
    sidebarResizeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: sidebarWidth,
      width: sidebarWidth,
    }
    // Not every environment implements pointer capture; the drag still works
    // without it because the move handler is bound to the same element.
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setResizingSidebar(true)
  }

  function sidebarResizeMove(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = sidebarResizeRef.current
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return
    }
    // Recorded on the gesture as well as in state: a release can arrive
    // before React commits this update, and the release must persist the width
    // the pointer actually ended on.
    const next = Math.min(sidebarResizeLimit, clampSidebarWidth(
      gesture.startWidth + (event.clientX - gesture.startX),
    ))
    gesture.width = next
    setSidebarWidth(next)
  }

  function sidebarResizeEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = sidebarResizeRef.current
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return
    }
    sidebarResizeRef.current = undefined
    setResizingSidebar(false)
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    }
    commitSidebarWidth(gesture.width)
  }

  function sidebarResizeKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 32 : 8
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      commitSidebarWidth(sidebarWidth - step)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      commitSidebarWidth(sidebarWidth + step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      resetSidebarWidth()
    }
  }

  const sidebarGestureRef = useRef<
    | {
        startX: number
        startY: number
        startedAt: number
        action: 'open' | 'close'
      }
    | undefined
  >(undefined)
  const sortableDragActiveRef = useRef(false)

  const orderedComputers = useMemo(() => {
    const rank = new Map(computerOrder.map((id, index) => [id, index]))
    return [...computers].sort(
      (left, right) =>
        (rank.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
        (rank.get(right.id) ?? Number.MAX_SAFE_INTEGER),
    )
  }, [computerOrder, computers])
  const sessionsByComputer = useMemo(() => {
    const grouped = new Map<string, ManagedSession[]>()
    for (const computer of orderedComputers) {
      grouped.set(
        computer.id,
        orderSessionLane(
          sessions.filter((session) => session.computerId === computer.id),
          sessionOrder[computer.id] || [],
          sessionSort,
          backgroundTaskSnapshots,
        ),
      )
    }
    return grouped
  }, [orderedComputers, sessionOrder, sessions, sessionSort, backgroundTaskSnapshots])
  const listedHiddenKeys = useMemo(() => {
    if (replacementHolds.length === 0) return hiddenSessionKeys
    const keys = new Set(hiddenSessionKeys)
    for (const session of sessions) {
      const key = sessionKey(session)
      if (replacementHolds.some((hold) =>
        hold.computerId === session.computerId && !hold.known.has(key))) {
        keys.add(key)
      }
    }
    return keys
  }, [hiddenSessionKeys, replacementHolds, sessions])
  const listedUnreadKeys = useMemo(() => {
    if (unreadSaves.size === 0) return unreadSessionKeys
    const keys = new Set(unreadSessionKeys)
    for (const [key, unread] of unreadSaves) {
      if (unread) keys.add(key)
      else keys.delete(key)
    }
    return keys
  }, [unreadSaves, unreadSessionKeys])
  const markingUnreadKeys = useMemo(() => new Set(unreadSaves.keys()), [unreadSaves])
  // Each category's sessions in the order the list shows them: its own order
  // under Custom order, and the chosen sort otherwise, as under a computer.
  const categorizedSessions = useMemo(() => {
    const byKey = new Map(sessions.map((session) => [sessionKey(session), session]))
    return sessionCategories.categories.map((category) => ({
      category,
      sessions: orderSessionLane(
        category.sessions.flatMap((key) => byKey.get(key) ?? []),
        category.sessions,
        sessionSort,
        backgroundTaskSnapshots,
      ),
    }))
  }, [backgroundTaskSnapshots, sessionCategories.categories, sessionSort, sessions])
  // A row the keyboard just moved into a collapsed category stays in sight
  // there, focused, until the focus or a press goes somewhere else.
  const [keyboardMovedKey, setKeyboardMovedKeyState] = useState<string>()
  // The same at once, for a move the hub settles later.
  const keyboardMovedKeyRef = useRef<string | undefined>(undefined)
  const setKeyboardMovedKey = useCallback((
    next: string | undefined | ((current: string | undefined) => string | undefined),
  ) => {
    keyboardMovedKeyRef.current = typeof next === 'function' ? next(keyboardMovedKeyRef.current) : next
    setKeyboardMovedKeyState(keyboardMovedKeyRef.current)
  }, [])
  // Set while the app moves the focus after a move, which is not the user going elsewhere.
  const movingKeyboardFocusRef = useRef(false)
  useEffect(() => {
    if (!keyboardMovedKey) return
    const leave = (event: Event) => {
      if (movingKeyboardFocusRef.current) return
      const row = event.target instanceof Element ? event.target.closest('[data-session-row]') : null
      if (row?.getAttribute('data-session-row') !== keyboardMovedKey) setKeyboardMovedKey(undefined)
    }
    // A press on blank space takes the focus to the page without a focusin.
    document.addEventListener('focusin', leave)
    document.addEventListener('pointerdown', leave)
    return () => {
      document.removeEventListener('focusin', leave)
      document.removeEventListener('pointerdown', leave)
    }
  }, [keyboardMovedKey, setKeyboardMovedKey])
  const revealedReadLaterKey = !selectedKey && readLaterReveal &&
    listedUnreadKeys.has(readLaterReveal.key) && listedHiddenKeys.has(readLaterReveal.key) === readLaterReveal.hidden
    ? readLaterReveal.key : undefined
  const navigationView = useMemo(
    () => sessionNavigationView(
      orderedComputers,
      sessionsByComputer,
      backgroundTaskSnapshots,
      sessionQuery,
      sessionFilter,
      { keys: listedHiddenKeys, shown: showHiddenSessions },
      listedUnreadKeys,
      {
        categories: categorizedSessions,
        selectedKey,
        revealedKey: revealedReadLaterKey,
        keptKey: keyboardMovedKey,
        collapsedShows: sessionCategories.collapsedShows,
      },
    ),
    [
      orderedComputers,
      sessionsByComputer,
      backgroundTaskSnapshots,
      sessionQuery,
      sessionFilter,
      listedHiddenKeys,
      showHiddenSessions,
      listedUnreadKeys,
      categorizedSessions,
      selectedKey,
      revealedReadLaterKey,
      keyboardMovedKey,
      sessionCategories.collapsedShows,
    ],
  )
  // A pending row stands where its session will appear, so finishing the
  // creation does not move it.
  const placedSessionCreations = useMemo(
    () => orderedComputers.flatMap((computer) => {
      const creations = pendingSessionCreations.filter(
        (creation) => creation.computerId === computer.id,
      )
      if (!creations.length) return []
      const shown = new Set(
        navigationView.groups
          .find((group) => group.computer.id === computer.id)
          ?.sessions.map(sessionKey),
      )
      return pendingSessionPlacements(
        sessions.filter((session) => session.computerId === computer.id),
        creations,
        sessionOrder[computer.id] || [],
        sessionSort,
        backgroundTaskSnapshots,
      ).flatMap(({ id, followers }) => {
        const creation = creations.find((entry) => entry.id === id)
        return creation
          ? [{ ...creation, before: followers.find((key) => shown.has(key)) }]
          : []
      })
    }),
    [
      backgroundTaskSnapshots,
      navigationView,
      orderedComputers,
      pendingSessionCreations,
      sessionOrder,
      sessionSort,
      sessions,
    ],
  )
  const selected = useMemo(
    () => sessions.find((session) => sessionKey(session) === selectedKey),
    [selectedKey, sessions],
  )
  const forkedFrom = selected?.forkedFrom
  const forkComputerId = selected?.computerId
  const forkParent = useMemo(() => forkedFrom && sessions.find((session) =>
    session.id === forkedFrom.sessionId && session.computerId === forkComputerId &&
      listsAsOpen(session, new Set(computers.map(({ id }) => id)))
  ), [computers, forkComputerId, forkedFrom, sessions])
  // What its composer is drawn for. Nothing is ever sent to it: what is sent
  // there is held until the session exists.
  const startingComposerSession = useMemo(
    (): ManagedSession | undefined => selectedStart && {
      id: selectedStart.id,
      computerId: selectedStart.computerId,
      computerName: selectedStart.computerName,
      cwd: selectedStart.cwd,
      provider: selectedStart.provider,
      executionMode: selectedStart.executionMode,
      title: 'New session',
      status: 'idle',
      updatedAt: new Date(selectedStart.startedAt).toISOString(),
      messages: [],
    },
    [selectedStart],
  )
  const hasSelectedSession = Boolean(selected)
  // Drops a pending message once its session's transcript has it, or once the
  // session has settled for a while without ever logging it.
  useEffect(() => {
    if (Object.keys(pendingEchoes).length === 0) return
    const owner = (key: string) => sessions.find((session) => sessionKey(session) === key)
    const prune = () => setPendingEchoes((current) =>
      prunePendingEchoMap(current, owner, Date.now()))
    const now = Date.now()
    const pruned = prunePendingEchoMap(pendingEchoes, owner, now)
    const deadline = nextPendingEchoDeadline(pruned)
    if (pruned === pendingEchoes && deadline === undefined) return
    const timer = window.setTimeout(
      prune,
      pruned === pendingEchoes ? Math.max(0, deadline! - now) : 0,
    )
    return () => window.clearTimeout(timer)
  }, [pendingEchoes, sessions])
  const selectedPendingEchoes = useMemo(
    // Whatever the transcript has already logged is hidden at once, so the
    // message never shows twice; the effect above retires the rest.
    () => selected
      ? unloggedPendingEchoes(
        pendingEchoes[sessionKey(selected)] || [],
        selected.messages,
        selected.messagesStart,
      )
      : [],
    [pendingEchoes, selected],
  )
  const selectedMessages = selected?.messages
  const lastUserIndex = useMemo(() => uiV2
    ? selectedMessages?.findLastIndex((message) => message.role === 'user' && !message.appGenerated) ?? -1
    : -1, [selectedMessages, uiV2])
  const acceptKnowledgeRoot = useCallback((binding: SessionKnowledgeBinding) => {
    if (!binding.rootId) return
    if (!binding.available) {
      markKnowledgeRootRemoved(binding.rootId)
      setRoots((current) => current.some((root) => root.id === binding.rootId)
        ? current.filter((root) => root.id !== binding.rootId) : current)
      return
    }
    const root = binding.root
    if (
      !root || root.id !== binding.rootId ||
      forgottenComputers.current.has(binding.computerId) ||
      forgottenComputers.current.has(root.computerId) ||
      removedKnowledgeRoots.current.has(root.id)
    ) return
    setRoots((current) => current.some((entry) => entry.id === root.id)
      ? current : [structuredClone(root), ...current])
  }, [markKnowledgeRootRemoved, setRoots])
  // A tab switch hides the reader, not the file selection in flight. Keep
  // its root binding and generation live until it settles or the owner changes.
  const knowledgeActive = knowledgeMode !== 'hidden' || (v2Desktop && oracleOpen && knowledgeLoading)
  const sessionKnowledgeRoot = useSessionKnowledgeRoot(selected, knowledgeActive || addRootOpen, acceptKnowledgeRoot)
  const sessionKnowledgeRootRef = useRef(sessionKnowledgeRoot)
  sessionKnowledgeRootRef.current = sessionKnowledgeRoot
  const locationKnowledgeFile =
    locationKnowledgeTarget &&
    locationKnowledgeTarget.key === selectedKey
      ? locationKnowledgeTarget.file
      : undefined
  const rememberedKnowledgePosition = locationKnowledgeFile
    ? {
        rootId:
          sessionKnowledgeRoot.binding?.rootId ||
          (selectedKey ? knowledgePositions[selectedKey]?.rootId : undefined),
        ...(normalizeKnowledgeRelativePath(
          sessionKnowledgeRoot.binding?.rootPath,
        ) === knowledgeRootPath
          ? {}
          : {
              rootPath: normalizeKnowledgeRelativePath(
                sessionKnowledgeRoot.binding?.rootPath,
              ),
            }),
        path: knowledgeFolderForFile(locationKnowledgeFile),
        file: locationKnowledgeFile,
      }
    : selectedKey
      ? knowledgePositions[selectedKey]
      : undefined
  const resolvedKnowledgePosition = useMemo(
    () => knowledgePositionForBinding(sessionKnowledgeRoot.binding, rememberedKnowledgePosition),
    [sessionKnowledgeRoot.binding, rememberedKnowledgePosition],
  )
  const expectedKnowledgeRootId = selected ? resolvedKnowledgePosition?.rootId : undefined
  const selectedKnowledgeBinding = selected
    ? sessionKnowledgeRoot.binding
    : undefined
  const sessionKnowledgeBasePath =
    selectedKnowledgeBinding &&
    selectedKnowledgeBinding.rootId === expectedKnowledgeRootId
      ? normalizeKnowledgeRelativePath(selectedKnowledgeBinding.rootPath)
      : knowledgeRootPath
  const activeKnowledgeBasePath =
    selectedKnowledgeBinding &&
    selectedKnowledgeBinding.rootId === activeRootId
      ? normalizeKnowledgeRelativePath(selectedKnowledgeBinding.rootPath)
      : knowledgeRootPath
  const sessionRootReady = !selected || Boolean(sessionKnowledgeRoot.binding)
  const sessionRootUnavailable = Boolean(selected && expectedKnowledgeRootId && (
    (sessionKnowledgeRoot.binding?.rootId && !sessionKnowledgeRoot.binding.available) ||
    (knowledgeRootsLoaded && !roots.some((root) => root.id === expectedKnowledgeRootId))
  ))
  const sessionRootUnassigned = Boolean(selected && sessionRootReady && !expectedKnowledgeRootId)
  const sessionRootSwitching = Boolean(selected && (
    !sessionRootReady ||
    (expectedKnowledgeRootId && activeRootId !== expectedKnowledgeRootId && !sessionRootUnavailable)
  ))
  useLayoutEffect(() => {
    const binding = sessionKnowledgeRoot.binding
    if (
      !rootPicker?.session ||
      rootPicker.ownerKey !== selectedKey ||
      rootPicker.revision !== undefined ||
      !binding
    ) return
    setRootPicker((current) => current?.id === rootPicker.id
      ? { ...current, revision: binding.revision } : current)
    setRootChoice(expectedKnowledgeRootId
      ? {
          kind: 'root',
          rootId: expectedKnowledgeRootId,
          rootPath: sessionKnowledgeBasePath,
        }
      : { kind: 'working-folder', rootPath: knowledgeRootPath })
  }, [
    expectedKnowledgeRootId,
    rootPicker,
    selectedKey,
    sessionKnowledgeBasePath,
    sessionKnowledgeRoot.binding,
  ])

  useLayoutEffect(() => {
    const owner = rootCreationOwner.current
    const binding = sessionKnowledgeRoot.binding
    if (addRootOpen && owner && owner.key === selectedKey && owner.revision === undefined && binding) {
      owner.revision = binding.revision
    }
  }, [addRootOpen, selectedKey, sessionKnowledgeRoot.binding])

  useLayoutEffect(() => {
    if (!selectedKey || !hasSelectedSession || !sessionRootReady || !knowledgeRootsLoaded || !knowledgeActive) return
    const scope = `${selectedKey}:${expectedKnowledgeRootId || ''}:${sessionKnowledgeBasePath}:${sessionRootUnavailable}`
    if (appliedSessionRootScope.current === scope) return
    appliedSessionRootScope.current = scope
    if (expectedKnowledgeRootId) {
      setKnowledgePositions((current) =>
        current[selectedKey]?.rootId === expectedKnowledgeRootId &&
        normalizeKnowledgeRelativePath(current[selectedKey]?.rootPath) ===
          sessionKnowledgeBasePath
        ? current
        : {
            ...current,
            [selectedKey]: {
              rootId: expectedKnowledgeRootId,
              ...(sessionKnowledgeBasePath === knowledgeRootPath
                ? {}
                : { rootPath: sessionKnowledgeBasePath }),
              path: knowledgeRootPath,
            },
          },
      )
    }
    knowledgeRequest.current += 1
    knowledgeRestoreStartedKey.current = undefined
    knowledgePendingScrollKey.current = undefined
    knowledgeRestoredKey.current = undefined
    setKnowledgeLoading(false)
    if (!expectedKnowledgeRootId || sessionRootUnavailable) {
      setActiveRootId(undefined)
      setKnowledgeFolders({})
      setKnowledgeExpansion({ paths: [] })
      setKnowledgePath(knowledgeRootPath)
      setKnowledgeFile(undefined)
      setKnowledgeFragment(undefined)
      knowledgeViewOwnerKey.current = selectedKey
      knowledgeRestoredKey.current = selectedKey
    } else {
      setKnowledgeFolders({})
      const expansionScope = knowledgeExpansionKey(
        expectedKnowledgeRootId,
        sessionKnowledgeBasePath,
      )
      setKnowledgeExpansion({
        scope: expansionScope,
        paths: rememberedKnowledgeExpansion(
          expectedKnowledgeRootId,
          sessionKnowledgeBasePath,
        ),
      })
      setKnowledgePath(knowledgeRootPath)
      setKnowledgeFile(undefined)
      setKnowledgeFragment(undefined)
    }
  }, [
    expectedKnowledgeRootId, knowledgeActive, knowledgeRootsLoaded,
    hasSelectedSession, selectedKey, sessionKnowledgeBasePath,
    sessionRootReady, sessionRootUnavailable,
  ])

  useLayoutEffect(() => {
    selectKnowledgeRootRef.current = selectRoot
  })

  useLayoutEffect(() => {
    if (
      selected ||
      !activeRootId ||
      !knowledgeRootsLoaded ||
      knowledgeMode === 'hidden'
    ) {
      return
    }
    const scope = knowledgeExpansionKey(activeRootId, knowledgeRootPath)
    if (knowledgeExpansion.scope === scope) {
      return
    }
    void selectKnowledgeRootRef.current(activeRootId, true)
  }, [
    activeRootId,
    knowledgeExpansion.scope,
    knowledgeMode,
    knowledgeRootsLoaded,
    selected,
  ])

  // The native shell shows how many sessions are blocked on the user. This is
  // a no-op in a browser, so the badge never needs a capability check here.
  useEffect(() => {
    setShellBadge(attentionCount(sessions))
  }, [sessions, selectedKey])
  // An embedded webview gets no Web Push, so inside the shell the app raises
  // its own notifications from the live session stream. A browser keeps using
  // the hub's Web Push and must not double-notify, hence the shell check.
  // Which notifications may be raised, and whether Oracle is on screen, which
  // makes Oracle's own redundant. The event socket's handlers read these.
  const notificationScopeRef = useRef(profile.notificationScope)
  notificationScopeRef.current = profile.notificationScope
  const oracleOnScreenRef = useRef(false)
  const eventSocketRef = useRef<WebSocket | undefined>(undefined)
  const eventSocketPatchesRef = useRef<SessionPatchReceiver | undefined>(undefined)
  /** Tells the hub whether Oracle is on screen, so it holds Oracle's pushes. */
  const reportOraclePresenceRef = useRef(() => {})
  const oracleCovered = v2Desktop && (settingsOpen || modalOpen)
  const oracleVisible = oracleOpen && !oracleCovered
  reportOraclePresenceRef.current = () => {
    const socket = eventSocketRef.current
    if (socket?.readyState !== 1 || typeof socket.send !== 'function') return
    socket.send(JSON.stringify({ type: 'presence', oracleVisible: oracleOnScreenRef.current }))
  }
  useEffect(() => {
    const report = () => {
      const onScreen = oracleVisible && document.visibilityState === 'visible'
      const changed = onScreen !== oracleOnScreenRef.current
      oracleOnScreenRef.current = onScreen
      if (changed) reportOraclePresenceRef.current()
      if (onScreen) {
        // Opening Oracle clears what it raised, as opening a session does. A
        // desktop shell has no withdrawal API, so there this does nothing.
        withdrawShellNotifications(oracleNotificationTags)
        void clearPushNotifications(oracleNotificationTags).catch((caught: unknown) => {
          console.warn('Unable to clear Oracle notifications:', caught)
        })
      }
    }
    report()
    document.addEventListener('visibilitychange', report)
    // The hub forgets a report after 90 seconds, so one from a phone that
    // froze cannot hold Oracle's notifications back for long.
    const renew = window.setInterval(() => {
      if (oracleOnScreenRef.current) reportOraclePresenceRef.current()
    }, 30_000)
    return () => {
      document.removeEventListener('visibilitychange', report)
      window.clearInterval(renew)
    }
  }, [oracleVisible])
  // The shell has no Web Push, so it raises Oracle's notifications itself,
  // classified exactly as the hub classifies them.
  const oracleShellNotifierRef = useRef<OracleNotifier | undefined>(undefined)
  const raiseOracleShellNotificationRef = useRef((_event: ManagerEvent) => {})
  raiseOracleShellNotificationRef.current = (event) => {
    if (!nativeShell()) return
    oracleShellNotifierRef.current ??= new OracleNotifier()
    const payload = oracleShellNotifierRef.current.next(event)
    if (!payload || oracleOnScreenRef.current) return
    if (!notificationAllowed(notificationScopeRef.current, 'oracle')) return
    sendShellNotification({
      tag: payload.tag,
      title: payload.title,
      body: payload.body,
      urgent: payload.priority === 'high',
    })
  }
  // Hub alerts reach a browser by Web Push; the shell raises them itself.
  const raiseAlertShellNotificationRef = useRef((_computerId: string | undefined, _message: string) => {})
  raiseAlertShellNotificationRef.current = (computerId, message) => {
    if (!nativeShell() || !notificationAllowed(notificationScopeRef.current, 'alert')) return
    const payload = alertNotification(computerId, message)
    sendShellNotification({ tag: payload.tag, title: payload.title, body: payload.body, urgent: true })
  }
  const notificationStateRef = useRef<Map<string, SessionNotificationState>>(
    new Map(),
  )
  const scheduleShellNotifierRef = useRef(new ScheduleShellNotifier())
  const raiseScheduleShellNotificationRef = useRef((_record: import('../shared/notification-center').NotificationRecord) => {})
  raiseScheduleShellNotificationRef.current = (record) => {
    if (!nativeShell()) return
    const notification = scheduleShellNotifierRef.current.next(record, {
      scope: notificationScopeRef.current, mutedKeys: mutedSessions, activeKey: selectedKey,
      documentVisible: document.visibilityState === 'visible',
    })
    if (notification) sendShellNotification(notification)
  }
  useEffect(() => {
    if (!nativeShell()) {
      return
    }
    const previous = notificationStateRef.current
    notificationStateRef.current = notificationState(sessions)
    // The hub applies the scope to Web Push; the shell raises its own, so it
    // applies the same scope here.
    if (!notificationAllowed(notificationScopeRef.current, 'session')) {
      return
    }
    for (const notification of shellNotifications(sessions, {
      previous,
      computerNames: new Map(
        computers.map((computer) => [computer.id, computer.name]),
      ),
      mutedKeys: mutedSessions,
      activeKey: selectedKey,
      documentVisible: document.visibilityState === 'visible',
    })) {
      sendShellNotification(notification)
    }
  }, [computers, mutedSessions, selectedKey, sessions])
  // An `agentic://` link may arrive before the session list has loaded, so the
  // key is set optimistically and resolves once that session appears.
  useEffect(
    () =>
      onShellDeepLink((target) => {
        historyIntentRef.current = 'push'
        setLocationKnowledgeTarget(undefined)
        // A link written before a clear names a session that is gone, exactly
        // as a Back entry can, so it follows the same lineage rather than
        // falling through to whichever session happens to be first.
        const key = followReplacementsRef.current(
          sessionKey({ computerId: target.computerId, id: target.sessionId }),
        )
        setSelectedKey(key)
        rememberOpenedSession(key)
        setSidebarOpen(false)
      }),
    [rememberOpenedSession],
  )
  const selectedBackgroundTasks = selected
    ? taskSnapshot(backgroundTaskSnapshots, selected)
    : undefined
  const selectedHasRunningBackgroundAgent =
    hasRunningBackgroundAgent(selectedBackgroundTasks)
  const selectedHasActiveBackgroundTasks =
    hasActiveBackgroundTasks(selectedBackgroundTasks)
  const foregroundHandoff = useForegroundHandoff(
    selected, selected ? sessionEventSequenceRef.current.get(sessionKey(selected)) || 0 : 0,
  )
  const selectedForegroundTurnActive = useMemo(
    () => foregroundHandoff.active || Boolean(selected && hasForegroundTurn(selected, selectedBackgroundTasks)),
    [foregroundHandoff.active, selected, selectedBackgroundTasks],
  )
  const selectedQueueAvailable =
    selected?.status === 'running' ||
    (selected?.executionMode === 'sdk' && selectedHasRunningBackgroundAgent)
  const composer = selectedKey ? composerDrafts[selectedKey]?.text || '' : ''
  // Dictation shows its words in the composer of the session it writes into.
  const dictationHere = liveDictation.status !== 'idle' && dictationTarget !== undefined &&
    selectedKey === dictationTarget
  // What the text box shows: while dictating here, the draft with the words in it.
  const composerShown = dictationHere && liveDictation.draft !== undefined ? liveDictation.draft : composer
  // The one thing that hides a held queue's line (#1052) or #1127's while it
  // is there: the open on-screen keyboard. Whatever leaves its saying to the
  // line reads this too.
  const holdLineHidden = keyboardOpen
  // Opening another session finishes dictation into the one it started in, and
  // drops a send waiting on its words, even if the reader comes back before
  // they arrive: they stay in its draft.
  const { status: dictationStatus, stop: stopDictation } = liveDictation
  useEffect(() => {
    if (!dictationTarget || selectedKey === dictationTarget) return
    if (dictationSendRef.current) {
      dictationSendRef.current = undefined
      announceCategory('Not sent: another session is open')
    }
    if (dictationStatus === 'connecting' || dictationStatus === 'listening') stopDictation()
  }, [selectedKey, dictationTarget, dictationStatus, stopDictation])

  // Once dictation has stored its final words, sends them as Enter or Send
  // would have, but only while their session is still the open one.
  useEffect(() => {
    if (!dictationSend || dictationHere) return
    setDictationSend(undefined)
    if (!selectedKey || followReplacementsRef.current(selectedKey) !== followReplacementsRef.current(dictationSend.key)) {
      announceCategory('Not sent: another session is open')
      return
    }
    // Not deferred: Send would refuse it silently while another one is out.
    if (sending && dictationSend.action !== 'save-edit') {
      announceCategory('Not sent: another message is still being sent. Your words are in the message box.')
      return
    }
    if (dictationSend.action === 'save-edit') void saveQueuedPromptEdit()
    else void submitMessage(dictationSend.action === 'queue')
  }, [dictationSend, dictationHere, selectedKey, sending, submitMessage, saveQueuedPromptEdit])

  // Until its file is stored, a reference is in its draft by name only. It goes
  // once the draft has none of its session's names, whatever it was that changed
  // it. So each title is kept as it is seen, for after a reload or a new one.
  useEffect(() => {
    const titleOf: TitleOf = (target) => referredSession(sessions, computers, target)?.title
    for (const [key, rows] of Object.entries(composerAttachments)) {
      for (const { id, name, reference } of rows) {
        const title = reference && mentionName(titleOf(reference) ?? '')
        if (title && title !== name && !reference.mentionedAs?.includes(title)) {
          updateAttachment(key, id, { reference: { ...reference, mentionedAs: [...(reference.mentionedAs ?? []), title] } })
        }
      }
      const draft = composerDrafts[key] && durableComposerDraft(key, composerDrafts[key])
      retireAttachments(rows.filter((row) =>
        row.reference && !row.promptText && !composerDraftContainsAttachment(draft, row, rows, titleOf)))
    }
  }, [composerDrafts, composerAttachments, computers, sessions])

  const selectedAttachments = selectedKey
    ? composerAttachments[selectedKey] || []
    : []
  const composerDraftRecovered = Boolean(
    selectedKey
    && composer
    && initialComposerDraftText.current?.[selectedKey] === composer,
  )
  const missingAcceptanceOwners = Object.entries(composerDrafts).flatMap(
    ([key, draft]) => {
      const pending = draft.pendingSubmission
      if (!pending?.accepted || hasComposerAcceptanceReceipt(
        composerAcceptanceReceipts.current, key, pending,
      )) {
        return []
      }
      const owner = sessions.find((session) => sessionKey(session) === key)
      const separator = key.indexOf(':')
      const computerId = key.slice(0, separator)
      const computerName = owner?.computerName ||
        computers.find((computer) => computer.id === computerId)?.name ||
        computerId
      return [`${owner?.title || key.slice(separator + 1)} on ${computerName}`]
    },
  )
  const acceptanceReceiptMissing = missingAcceptanceOwners.length > 0
  // What each shortcut answers to now: its default unless the reader has
  // changed it.
  const shortcuts = shortcutDefaults.map((entry) => ({
    ...entry,
    hidden: v2Desktop && entry.id === 'toggleOracleDock',
    binding: shortcutOverrides[entry.id] || entry.binding,
  }))

  const selectedSupportsSideQuestions = Boolean(selected) && computerProviders(
    computers.find((computer) => computer.id === selected?.computerId),
  ).find((provider) => provider.id === (selected?.provider || 'copilot'))
    ?.supportsSideQuestions === true
  const selectedSideThread = selected ? sideQuestions[sessionKey(selected)] : undefined
  // The message bar asks aside while the selected session's thread is open.
  const askingAside = Boolean(selectedSupportsSideQuestions && selectedSideThread?.open)
  const sideQuestionPending = Boolean(
    selectedSideThread?.entries.some((entry) => entry.status === 'pending'),
  )
  const sideQuestionDraft = askingAside ? selectedSideThread?.draft || '' : undefined
  // The confirmation lasts only while its session is still listed, so a session
  // closed elsewhere does not bring it back when it is reopened. Settled while
  // rendering, before anything can show the stale question.
  const closeRequestSession = closeRequest
    ? sessions.find((session) => sessionKey(session) === sessionKey(closeRequest))
    : undefined
  if (closeRequest && !closeRequestSession) {
    setCloseRequest(undefined)
  }
  const hasBlockingUi =
    Boolean(shellView) ||
    newSessionOpen ||
    Boolean(forkRequest) ||
    Boolean(closeRequestSession) ||
    recentlyClosedOpen ||
    statuslineOpen ||
    settingsOpen ||
    runtimeOpen ||
    Boolean(resourcesView) ||
    (renameOpen && Boolean(selected)) ||
    (cwdOpen && Boolean(selected)) ||
    (workspaceOpen && Boolean(selected)) ||
    addRootOpen ||
    Boolean(rootPicker || rootRemovalTarget) ||
    Boolean(selected?.pendingPermission || selected?.pendingUserInput)
  selectedRef.current = selected
  sessionsRef.current = sessions
  // Only the running tool is wanted, but finding it walks the whole
  // transcript, and this sits in the render path -- which every composer
  // keystroke runs. Held against the messages so typing does not re-scan a
  // long session for something that has not changed.
  const currentTool = useMemo(
    () => {
      const running = (message: ChatMessage) =>
        message.role === 'activity' && message.activityStatus === 'running'
      // Rows carried from before the window come before every row held.
      return selected?.messages.findLast(running) ?? selected?.carriedMessages?.findLast(running)
    },
    [selected?.messages, selected?.carriedMessages],
  )
  const hasRunningTool = currentTool?.activityStatus === 'running'
  // A question or permission still waiting for an answer; an expired one is
  // only said in the session's line, so it brings nothing into view.
  const pendingActionId =
    (selected?.pendingPermission?.stale ? undefined : selected?.pendingPermission?.requestId) ||
    (selected?.pendingUserInput?.stale ? undefined : selected?.pendingUserInput?.requestId)
  const selectedComputerId = selected?.computerId
  const selectedSessionId = selected?.id
  const selectedComputerOnline = computers.some(
    (computer) => computer.id === selectedComputerId && computer.online,
  )
  // Reading ahead: once the open session is drawn and the event socket is
  // there to keep them fresh, the next sessions in the sidebar are read
  // passively while the page is idle, so opening one draws it at once.
  const prefetchStarts = useRef(new Map<string, number>())
  const interruptPrefetch = useSessionPrefetch({
    ready: !loading && windowedHub && eventSocketOpen && !sending && queueActionId === undefined &&
      drawnSessionKey === (selected ? sessionKey(selected) : ''),
    candidates: () => prefetchCandidates(navigationView.visible, {
      selectedKey,
      hiddenKeys: listedHiddenKeys,
      computers,
      inFlight: (session) => sessionReadInFlight(session.computerId, session.id),
    }),
    read: (session, signal) => {
      prefetchStarts.current.set(sessionKey(session), eventSequenceRef.current)
      return getSession(session.computerId, session.id, signal, { passive: true })
    },
    install: (answer) => {
      const key = sessionKey(answer)
      const startedAt = prefetchStarts.current.get(key)
      prefetchStarts.current.delete(key)
      const current = sessionsRef.current.find((entry) => sessionKey(entry) === key)
      // Anything heard about the session or its computer -- removed, paired
      // again, gone offline -- since the read began is newer than what it
      // read, and a transcript held by now came some other way, so the answer
      // is dropped rather than merged. Nor is a session that has gone
      // meanwhile brought back.
      if (
        startedAt === undefined || !current || holdsTranscript(current) ||
        (sessionEventSequenceRef.current.get(key) || 0) > startedAt ||
        (computerEventSequenceRef.current.get(answer.computerId) || 0) > startedAt ||
        (computerRecordSequenceRef.current.get(answer.computerId) || 0) > startedAt
      ) return
      sessionsRef.current = upsertSession(sessionsRef.current, answer)
      setSessions((list) => upsertSession(list, answer))
    },
  })
  // An interrupted or archived record is read-only until it is reopened; the
  // server refuses these actions too.
  const selectedRetained = Boolean(selected?.interruption || selected?.archivedAt)
  const selectedClosing = Boolean(selected && closingSessions.has(sessionKey(selected)))
  const selectedQueueHeadIsSteering = Boolean(
    selected?.status === 'running' &&
    selected.executionMode === 'tmux' &&
    selectedComputerOnline &&
    !selectedRetained &&
    !selected.pendingUserInput &&
    !selected.pendingPermission &&
    !selected.failedPrompt &&
    !selected.recoveryAcknowledgementPending &&
    !selected.queuedDispatch &&
    !selected.terminalQueueDispatchPending &&
    selected.queueState?.state !== 'error' &&
    selected.recoverySeedState !== 'pending' &&
    selected.recoverySeedState !== 'dispatching' &&
    selected.queuedPrompts?.[0]?.steer === true &&
    !selected.queuedPrompts[0].command &&
    !selected.queuedPrompts[0].stoppedAt,
  )
  const selectedLifecycleBlocked = !selectedComputerOnline ||
    selectedRetained ||
    selected?.status !== 'idle' ||
    Boolean(selected?.pendingUserInput || selected?.pendingPermission)
  const selectedRestartBlocked = !selectedComputerOnline ||
    selectedRetained ||
    (selected?.status !== 'idle' && selected?.status !== 'error') ||
    Boolean(selected?.pendingUserInput || selected?.pendingPermission)
  const workspaceInsertUnavailableReason = selected && !selectedComputerOnline
    ? `Reconnect ${selected.computerName} to add a file reference.`
    : undefined
  const selectedNotificationsMuted = selected
    ? mutedSessions.includes(sessionKey(selected))
    : false
  const selectedProviderCapability = selected
    ? computerProviders(
        computers.find((computer) => computer.id === selected.computerId),
      ).find((provider) => provider.id === (selected.provider || 'copilot'))
    : undefined
  const selectedForking = Boolean(selected && forkingSessions.has(forkKey(selected)))
  const selectedForkOutcome = selected && !selectedForking ? forkOutcomes[forkKey(selected)] : undefined
  function sessionForkBlocked(session: ManagedSession) {
    const computer = computers.find(({ id }) => id === session.computerId)
    return forkBlockedReason(session, {
      supported: (session.provider ?? 'copilot') === 'copilot' && computerProviders(computer)
        .some((provider) => provider.id === 'copilot' && provider.supportsSessionFork === true),
      online: computer?.online === true,
      closing: closingSessions.has(sessionKey(session)),
      forking: forkingSessions.has(forkKey(session)),
    })
  }
  const selectedForkBlocked = selected ? sessionForkBlocked(selected) : undefined
  const selectedHasStaleInteraction =
    selected?.pendingPermission?.stale === true ||
    selected?.pendingUserInput?.stale === true
  const selectedShowsRecovery =
    selected?.provider !== 'claude' &&
    selectedProviderCapability?.supportsContextRecovery === true
  const selectedSupportsBackgroundTasks = selected
    ? supportsBackgroundTasks(
        computers.find((computer) => computer.id === selected.computerId),
        selected.provider,
      ) || selectedBackgroundTasks?.supported === true
    : false
  // The open session's one line above the message box: its own state first,
  // then a fork's progress or outcome, which waits behind it.
  const sessionLine = !selected ? undefined
    : !signInExpired && selected.restartRecovery?.state === 'recovering' ? 'recovering'
      : !signInExpired && selected.restartRecovery?.state !== 'waiting-permission'
        && (selected.interruption || selected.archivedAt) ? 'stopped'
        : selectedHasStaleInteraction && !selectedShowsRecovery ? 'expired'
          : selectedForking ? 'forking' : selectedForkOutcome ? 'fork-outcome' : undefined
  // A request the session can no longer answer; the stopped line always names
  // it, since the store marks it stale in the same write that stops the session.
  const selectedExpiredRequest = selectedHasStaleInteraction
    ? selected?.pendingPermission?.title || selected?.pendingUserInput?.question : undefined
  // A title that ends its own sentence gets no second full stop.
  const expiredRequestSentence = selectedExpiredRequest
    && `Previous request expired: ${selectedExpiredRequest}${/[.?!]$/.test(selectedExpiredRequest) ? '' : '.'}`
  // The recovering or stopped line's own words.
  const sessionLineText = !selected ? undefined
    : sessionLine === 'recovering'
      ? selected.restartRecovery?.message || 'Recovering the SDK session. Queued work will wait until recovery finishes.'
      : sessionLine === 'stopped' ? selected.restartRecovery?.message || retainedSessionNotice(selected) : undefined
  // What the recovering, stopped or expired line says, drawn by the line and
  // said by one always-mounted region, so the two can't differ.
  const sessionLineSentence = sessionLine === 'recovering' ? sessionLineText
    : sessionLine === 'stopped' ? `${sessionLineText}${expiredRequestSentence ? ` ${expiredRequestSentence}` : ''}`
      : sessionLine === 'expired' ? `${expiredRequestSentence} Send a new prompt to continue.` : ''
  const selectedCanRecover =
    selectedShowsRecovery &&
    selectedComputerOnline &&
    !selectedRetained &&
    (selected?.status === 'idle' ||
      selected?.status === 'error') &&
    ((!selected?.pendingPermission &&
      !selected?.pendingUserInput) ||
      selectedHasStaleInteraction) &&
    !selected?.queuedDispatch &&
    selected?.recoverySeedState !== 'pending' &&
    selected?.recoverySeedState !== 'dispatching' &&
    !hasRunningTool &&
    (!selectedSupportsBackgroundTasks || selectedBackgroundTasks !== undefined) &&
    !selectedHasActiveBackgroundTasks
  const mentions = useSessionMentions({
    sessions,
    ownerKey: selectedKey,
    text: composer,
    // A file about a session is stored with this one, as attachments are.
    available: Boolean(selected) && !askingAside && !dictationHere && !recording,
    announce: announceCategory,
    onChoose: referToSession,
  })
  const openReferredSessionRef = useRef<(session: ManagedSession) => void>(undefined)
  openReferredSessionRef.current = (session) => {
    selectSession(session)
    settleForkFocus(sessionKey(session))
  }
  const sessionReferences = useMemo(
    () => ({
      find: (target: SessionReferenceTarget) => referredSession(sessions, computers, target),
      open: (session: ManagedSession) => openReferredSessionRef.current?.(session),
    }),
    [computers, sessions],
  )
  const commandQuery = composer.startsWith('/')
    ? composer.slice(1).split(/\s/, 1)[0].toLowerCase()
    : ''
  // The list is replaced only once the selected session's own arrives. Until
  // then a session that does not answer side questions is offered no /ask at
  // all, since the one on hand, the app's or the agent's, is another session's.
  const sessionCommands = useMemo(
    () => selectedSupportsSideQuestions
      ? commands
      : commands.filter((command) => command !== sideQuestionWebCommand &&
        (commandsKey === selectedKey ||
          ![command.name, ...(command.aliases || [])]
            .some((name) => sideQuestionCommand(`/${name}`)))),
    [commands, commandsKey, selectedKey, selectedSupportsSideQuestions],
  )
  const commandSuggestions = useMemo(
    () =>
      composer.startsWith('/')
        ? sessionCommands
            .filter(
              (command) =>
                command.name.toLowerCase().startsWith(commandQuery) ||
                slashShortcut(command.name).startsWith(commandQuery) ||
                command.aliases?.some((alias) =>
                  alias.toLowerCase().startsWith(commandQuery),
                ),
            )
            .slice(0, 8)
        : [],
    [commandQuery, composer, sessionCommands],
  )
  const showCommandMenu =
    !askingAside &&
    commandSuggestions.length > 0 &&
    !mentions.active &&
    !composer.slice(1).includes(' ') &&
    !commandMenuDismissed
  const defaultComputerId =
    (selectedComputerId &&
    computers.some(
      (computer) => computer.id === selectedComputerId && computer.online,
    )
      ? selectedComputerId
      : selectedStart &&
          computers.some((computer) => computer.id === selectedStart.computerId && computer.online)
        ? selectedStart.computerId
        : computers.find((computer) => computer.isLocal)?.id) ||
    computers.find((computer) => computer.online)?.id

  const applyBackgroundTaskSnapshot = useCallback(
    (
      session: ManagedSession,
      snapshot: BackgroundTaskSnapshot,
      startedAtSequence: number,
    ) => {
      const key = sessionKey(session)
      if (
        (backgroundTaskEventSequenceRef.current.get(key) || 0) >
        startedAtSequence
      ) {
        return
      }
      setBackgroundTaskSnapshots((current) => ({
        ...current,
        [key]: snapshot,
      }))
    },
    [],
  )

  // A failure goes into the dialog while it is open for that session, otherwise to the app.
  const backgroundTasksFailed = useCallback((caught: unknown, ownerKey: string) => {
    const message = caught instanceof Error ? caught.message : String(caught)
    if (backgroundTasksOpenRef.current && selectedKeyStateRef.current === ownerKey) setBackgroundTasksError({ key: ownerKey, message })
    else setError(message)
  }, [])
  const loadBackgroundTasks = useCallback(
    // `asked`: the Background tasks dialog asked for this read (opening it, Refresh).
    async (session: ManagedSession, force = false, reportFailure = true, asked = false): Promise<void> => {
      const key = sessionKey(session)
      if (
        !supportsBackgroundTasks(
          computersRef.current.find(
            (computer) => computer.id === session.computerId,
          ),
          session.provider,
        )
      ) {
        return
      }
      const active = backgroundTaskRequestsRef.current.get(key)
      if (active) {
        if (force) {
          const queuedRefreshes = queuedBackgroundTaskRefreshesRef.current
          queuedRefreshes.set(key, (queuedRefreshes.get(key) ?? false) || asked)
        }
        active.reportFailure &&= reportFailure
        active.asked ||= asked
        return active.work
      }
      if (!force && backgroundTaskSnapshotsRef.current[key]) {
        return
      }
      const read = async (): Promise<void> => {
        const startedAtSequence = eventSequenceRef.current
        let failure: unknown
        if (
          backgroundTasksOpenRef.current &&
          selectedKeyStateRef.current === key
        ) {
          // A read the dialog asked for replaces its last failure; any other leaves it.
          if (request.asked) setBackgroundTasksError(undefined)
          setLoadingBackgroundTasks(true)
        }
        try {
          const snapshot = await listBackgroundTasks(
            session.computerId,
            session.id,
          )
          if (snapshot) {
            applyBackgroundTaskSnapshot(session, snapshot, startedAtSequence)
          }
        } catch (caught) {
          failure = caught
          // The dialog says what it asked for, also while the page recovers.
          if (request.asked) backgroundTasksFailed(caught, key)
          // While the page recovers from a return, unreachability is retried, not shown.
          else if (request.reportFailure && !(resumeRecoveringRef.current && isHubUnreachable(caught))) {
            setError(caught instanceof Error ? caught.message : String(caught))
          }
        } finally {
          backgroundTaskRequestsRef.current.delete(key)
          if (
            backgroundTasksOpenRef.current &&
            selectedKeyStateRef.current === key
          ) {
            setLoadingBackgroundTasks(false)
          }
        }
        const queuedAsked = queuedBackgroundTaskRefreshesRef.current.get(key)
        const queued = queuedBackgroundTaskRefreshesRef.current.delete(key)
        // The queued load asks as whoever queued it, not as the read it waited for.
        if (queued && (!failure || request.reportFailure || request.asked)) {
          return loadBackgroundTasks(session, true, request.reportFailure, queuedAsked)
        }
        if (failure) throw failure
      }
      const request = { work: Promise.resolve().then(read), reportFailure, asked }
      backgroundTaskRequestsRef.current.set(key, request)
      return request.work
    },
    [applyBackgroundTaskSnapshot, backgroundTasksFailed],
  )

  useEffect(() => {
    backgroundTaskSnapshotsRef.current = backgroundTaskSnapshots
    computersRef.current = computers
    backgroundTasksOpenRef.current = backgroundTasksOpen
    selectedKeyStateRef.current = selectedKey
  }, [
    backgroundTaskSnapshots,
    backgroundTasksOpen,
    computers,
    selectedKey,
    sessions,
  ])

  useEffect(() => {
    const updateViewport = () => {
      const viewport = window.visualViewport
      const activeElement = document.activeElement
      const editorFocused =
        activeElement instanceof HTMLElement &&
        activeElement.matches('input, textarea, select, [contenteditable="true"]')
      const visibleHeight = viewport?.height || window.innerHeight
      const viewportOffsetTop = viewport?.offsetTop || 0
      // A baseline from before the phone turned is the other orientation's
      // height, which can be shorter than what the keyboard leaves now. The
      // layout viewport does not give way to the keyboard, so it stands in
      // until a baseline can be taken with no editor focused.
      const layoutWidth = document.documentElement.clientWidth
      if (layoutWidth !== viewportBaselineWidthRef.current) {
        viewportBaselineWidthRef.current = layoutWidth
        viewportBaselineHeightRef.current = Math.max(
          window.innerHeight,
          visibleHeight,
          document.documentElement.clientHeight,
        )
      }
      const focusGapActive =
        !editorFocused &&
        Date.now() < keyboardFocusGapUntilRef.current
      const open = appKeyboardOpen({
        editorFocused,
        focusGapActive,
        baselineHeight: viewportBaselineHeightRef.current,
        viewportHeight: visibleHeight,
        viewportOffsetTop,
      })
      if (!editorFocused && !open) {
        viewportBaselineHeightRef.current = Math.max(
          window.innerHeight,
          visibleHeight,
        )
      }
      keyboardOpenRef.current = open
      const geometry = currentAppViewportGeometry(open)
      setKeyboardOpen(open)
      setViewportFillsWindow(geometry.fillsWindow)
      setViewportFillsScreen(geometry.fillsScreen)
      setViewportHeight(geometry.height)
      setViewportOffsetTop(geometry.offsetTop)
      resetStandaloneDocumentScroll(window, geometry.fillsScreen)
    }
    const timers = new Set<number>()
    const handleViewportChange = () => {
      updateViewport()
      for (const delay of appViewportSettleDelays) {
        const timer = window.setTimeout(() => {
          timers.delete(timer)
          updateViewport()
        }, delay)
        timers.add(timer)
      }
    }
    // Only an editor ends the gap: a press on Send or Dismiss keeps the keyboard's
    // layout for the gap, so its release lands where the press was (#1200).
    const handleFocusIn = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable="true"]')) {
        keyboardFocusGapUntilRef.current = 0
      }
      handleViewportChange()
    }
    const handleFocusOut = () => {
      keyboardFocusGapUntilRef.current = keyboardOpenRef.current
        ? Date.now() + keyboardFocusGapMs
        : 0
      handleViewportChange()
    }
    // Coming back to the app or turning the phone can change the window,
    // or put the keyboard away, without a resize event.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') handleViewportChange()
    }
    window.visualViewport?.addEventListener('resize', handleViewportChange)
    window.visualViewport?.addEventListener('scroll', handleViewportChange)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('orientationchange', handleViewportChange)
    window.addEventListener('pageshow', handleViewportChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('focusin', handleFocusIn)
    document.addEventListener('focusout', handleFocusOut)
    if (currentAppViewportGeometry(false).fillsScreen) handleViewportChange()
    return () => {
      window.visualViewport?.removeEventListener('resize', handleViewportChange)
      window.visualViewport?.removeEventListener('scroll', handleViewportChange)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('orientationchange', handleViewportChange)
      window.removeEventListener('pageshow', handleViewportChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      document.removeEventListener('focusin', handleFocusIn)
      document.removeEventListener('focusout', handleFocusOut)
      for (const timer of timers) {
        window.clearTimeout(timer)
      }
    }
  }, [])

  useEffect(() => {
    if (!viewportFillsScreen) return
    // iOS can restore document scroll after the viewport retries have ended.
    const resetScroll = () => resetStandaloneDocumentScroll(window, !keyboardOpenRef.current)
    window.addEventListener('scroll', resetScroll, { passive: true })
    return () => window.removeEventListener('scroll', resetScroll)
  }, [viewportFillsScreen])

  useEffect(() => {
    let active = true
    const startedAtRevision = muteRevisionRef.current
    void getPushSettings()
      .then((settings) => {
        if (active) {
          // This answer can be older than a clear that has since moved the
          // mute to a replacement it has never heard of, exactly as a
          // reconnect's answer can.
          applyMutedSessions(settings.mutedSessions, startedAtRevision)
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
    return () => {
      active = false
    }
  }, [])


  useEffect(() => {
    if (!knowledgeHydrated.current) {
      return
    }
    writeStored(
      'agentic-remote:knowledge-root',
      JSON.stringify(activeRootId),
    )
  }, [activeRootId])

  useEffect(() => {
    if (!knowledgeHydrated.current || !knowledgeExpansion.scope) {
      return
    }
    const stored = {
      ...restoredKnowledgeExpansion.current,
      [knowledgeExpansion.scope]: knowledgeExpansion.paths,
    }
    restoredKnowledgeExpansion.current = stored
    writeStored(
      'agentic-remote:knowledge-expanded',
      JSON.stringify(stored),
    )
  }, [knowledgeExpansion])

  useEffect(() => {
    writeStored(
      'agentic-remote:knowledge-mode',
      JSON.stringify(readerMode),
    )
  }, [readerMode])

  const showReadLaterList = useCallback(() => {
    stayInSessionListRef.current = true
    readIntentRef.current = undefined
    unreadHoldRef.current = undefined
    selectedKeyStateRef.current = undefined
    selectedRef.current = undefined
    pendingOpen.current = undefined
    readLaterRequestRef.current = undefined
    readLaterFocusRef.current = undefined
    setSelectedKey(undefined)
    setLocationKnowledgeTarget(undefined)
    setError(undefined)
    setSidebarView('sessions')
    setSidebarOpen(window.innerWidth <= 960)
  }, [])

  // The URL names a session and its Knowledge file. History state distinguishes
  // a deliberate return to the list from a fresh page that should open a session.
  useEffect(() => {
    syncSelectionAddressRef.current = () => {
      // Rewriting while sessions are still loading would drop the deep link
      // the loader is about to read.
      if (loading) {
        return
      }
      // A session still starting has no address yet. The one shown stays,
      // so Back and a reload go where they went before it opened.
      if (isPendingSessionKey(selectedKey)) {
        return
      }
      // Nor is there one while the first choice waits for the hub, or has yet
      // to be shown: the address still names the one it is made over.
      if (!selectedKey && (initialChoiceWaiting.current || addressLeft.current)) {
        return
      }
      const history = readerHistory.current
      // An older render may synchronize before the click and shortcut commit.
      // Wait for that selection before appending each of their entries.
      if (history.steps.length && history.revision !== readerHistoryRevision) return
      const selectedSession = sessions.find(
        (session) => sessionKey(session) === selectedKey,
      )
      // A selected session that is not in the list yet is not proof there is
      // nothing to name. Its computer may not have answered, or its
      // replacement may still be on its way, and rewriting the address to a
      // bare path loses the link outright: reloading before it arrives opens
      // something else, and the lineage that would have redirected the reader
      // has nobody left to redirect.
      const unresolved =
        !selectedSession && selectedKey && selectedKey.includes(':')
          ? {
              computer: selectedKey.slice(0, selectedKey.indexOf(':')),
              session: selectedKey.slice(selectedKey.indexOf(':') + 1),
            }
          : undefined
      const named = selectedSession
        ? { computer: selectedSession.computerId, session: selectedSession.id }
        : unresolved
      const namedKey = selectedSession
        ? sessionKey(selectedSession)
        : selectedKey
      const pendingFile =
        locationKnowledgeTarget &&
        locationKnowledgeTarget.key === namedKey
          ? locationKnowledgeTarget.file
          : undefined
      const openFile =
        knowledgeViewOwnerKey.current === namedKey
          ? knowledgeFile?.path
          : undefined
      const file =
        knowledgeMode === 'hidden' ? undefined : pendingFile || openFile
      const next = named
        ? `${window.location.pathname}?${new URLSearchParams(
            {
              ...named,
              ...(file ? { file } : {}),
            },
          ).toString()}`
        : window.location.pathname
      if (named) rememberInTab({ key: sessionKey({ computerId: named.computer, id: named.session }), file })
      for (const step of history.steps.splice(0)) {
        const address = `${window.location.pathname}?${new URLSearchParams(step)}`
        if (address !== `${window.location.pathname}${window.location.search}`) {
          window.history.pushState({}, '', address)
        }
      }
      const acted = addressLeft.current === `${window.location.pathname}${window.location.search}` &&
        navigator.userActivation?.hasBeenActive
      if (acted) addressLeft.current = undefined
      const intent = acted ? 'push' : historyIntentRef.current
      historyIntentRef.current = 'replace'
      const readLaterList = !named && stayInSessionListRef.current
      if (next === `${window.location.pathname}${window.location.search}` &&
        readLaterList === (window.history.state?.readLaterList === true)) {
        return
      }
      const state = readLaterList ? { readLaterList: true } : {}
      if (intent === 'push') {
        window.history.pushState(state, '', next)
      } else {
        // Auto-selection and stale links correct the address without leaving
        // a history entry the user never navigated to.
        window.history.replaceState(state, '', next)
      }
    }
  })

  useEffect(() => {
    syncSelectionAddressRef.current()
  }, [
    knowledgeFile?.path,
    knowledgeMode,
    loading,
    locationKnowledgeTarget,
    readerHistoryRevision,
    selectedKey,
    sessions,
  ])

  useEffect(() => {
    const followHistory = () => {
      const target = readSelectionFromLocation()
      readerHistory.current.steps.length = 0
      historyIntentRef.current = 'replace'
      if (target.readLaterList) {
        setReadLaterReveal(undefined)
        showReadLaterList()
        return
      }
      if (!target.selection) {
        setLocationKnowledgeTarget(undefined)
        // An entry that names no session cannot select one, so the address is
        // brought back in step with what is actually open.
        syncSelectionAddressRef.current()
        return
      }
      if (stayInSessionListRef.current) {
        stayInSessionListRef.current = false
        setReadLaterReveal(undefined)
        setSidebarOpen(false)
      }
      // Going back to a session that has since been cleared should open what
      // it became rather than nothing.
      const key = followReplacementsRef.current(target.selection)
      if (target.file) {
        setLocationKnowledgeTarget({ key, file: target.file })
        knowledgeRequest.current += 1
        const binding = sessionKnowledgeRootRef.current.binding
        const restoreCurrentSession = Boolean(
          key === selectedKeyStateRef.current &&
          binding?.rootId &&
          binding.available &&
          sessionKey({
            computerId: binding.computerId,
            id: binding.sessionId,
          }) === key,
        )
        knowledgePendingScrollKey.current = key
        knowledgeRestoreStartedKey.current = restoreCurrentSession
          ? key
          : undefined
        knowledgeRestoredKey.current = undefined
        knowledgeViewOwnerKey.current = restoreCurrentSession ? key : undefined
        setKnowledgeLoading(false)
        setKnowledgeFile(undefined)
        setKnowledgeFragment(undefined)
        if (v2Desktop) {
          setClosedPanel(undefined)
          setOverlayOracleOpen(false)
        }
        setKnowledgeModeState(knowledgeOpenModeRef.current)
        if (restoreCurrentSession && binding?.rootId) {
          restoreKnowledgeRef.current(
            {
              rootId: binding.rootId,
              path: knowledgeFolderForFile(target.file),
              file: target.file,
            },
            key,
            false,
          )
        }
      } else {
        setLocationKnowledgeTarget(undefined)
        // A read that has not landed yet still counts as a reader to close.
        // Waiting for a rendered file would let the read arrive afterwards
        // and reopen the document the reader just went back from, so the
        // generation is retired here as well: a restore is in flight while it
        // owns this key, and any file read while `knowledgeLoading` is set.
        const readPending =
          knowledgeRestoreStartedKey.current === key ||
          knowledgeLoadingRef.current
        if (
          key === selectedKeyStateRef.current &&
          (knowledgeFileStateRef.current || readPending)
        ) {
          knowledgeRequest.current += 1
          knowledgePendingScrollKey.current = undefined
          knowledgeRestoreStartedKey.current = undefined
          knowledgeRestoredKey.current = key
          knowledgeViewOwnerKey.current = key
          setKnowledgeLoading(false)
          setKnowledgeFile(undefined)
          setKnowledgeFragment(undefined)
        }
      }
      setSelectedKey(key)
      // Going Back or Forward to a session opens it; moving through the
      // documents of the one already open does not.
      if (key !== selectedKeyStateRef.current) {
        rememberOpenedSession(key)
      }
    }
    window.addEventListener('popstate', followHistory)
    return () => window.removeEventListener('popstate', followHistory)
  }, [rememberOpenedSession, showReadLaterList, v2Desktop])

  // Refreshed after every render so the shortcut always sees current state.
  useEffect(() => {
    // Bound to the window rather than the shell: closing a panel moves focus
    // back to the body, and the next shortcut must still work from there.
    appShortcutRef.current = (event: globalThis.KeyboardEvent) => {
      // Escape puts away whatever is on top. Before the guards below, because
      // an open dialog is exactly when this is wanted, and it has to work from
      // a field inside that dialog as much as from anywhere else.
      //
      // `defaultPrevented` is still respected: a menu or an unfinished edit
      // that has already answered Escape has said so that way, and closing the
      // panel around it as well would put two things away at one press.
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !event.isComposing
      ) {
        if (closeTopmostLayer(event.target)) {
          event.preventDefault()
        }
        return
      }
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.getModifierState('AltGraph') ||
        document.querySelector('.dialog[aria-modal="true"], [role="alertdialog"]') ||
        hasBlockingUi
      ) {
        return
      }
      // Which shortcut this is, asked of the list the reader can see and
      // change, rather than of keys written into this handler.
      const pressed = shortcuts.find((entry) =>
        !entry.hidden && bindingMatches(event, entry.binding),
      )
      if (!pressed) {
        return
      }
      if (pressed.id === 'toggleOracle') {
        if (!oracleIndicator.available) return
        const sessionComposer = composerRef.current
        const oracleComposer =
          event.target instanceof HTMLTextAreaElement &&
          event.target.getAttribute('aria-label') === 'Message Oracle'
        const fromSessionComposer = event.target === sessionComposer
        if (
          isEditableTarget(event.target) &&
          !fromSessionComposer &&
          !oracleComposer
        ) {
          return
        }
        event.preventDefault()
        if (oracleOpen && effectiveOraclePlacement === 'docked') {
          if (oracleComposer) {
            if (!focusActiveSessionComposer()) setOracleOpen(false)
          }
          else if (fromSessionComposer) oracleControlRef.current?.focusComposer()
          else {
            setOracleOpen(false)
            focusActiveSessionComposer()
          }
          return
        }
        if (oracleOpen) {
          setOracleOpen(false)
          focusActiveSessionComposer()
        } else {
          setOracleFocusRequest((request) => request + 1)
          setOracleOpen(true)
        }
        return
      }
      if (pressed.id === 'toggleOracleDock') {
        if (!oracleIndicator.available || !oracleOpen) return
        const sessionComposer = composerRef.current
        const oracleComposer =
          event.target instanceof HTMLTextAreaElement &&
          event.target.getAttribute('aria-label') === 'Message Oracle'
        const fromSessionComposer = event.target === sessionComposer
        if (
          isEditableTarget(event.target) &&
          !fromSessionComposer &&
          !oracleComposer
        ) {
          return
        }
        event.preventDefault()
        const nextPlacement =
          oraclePlacement === 'docked' ? 'overlay' : 'docked'
        changeOraclePlacement(nextPlacement)
        const nextEffectivePlacement =
          nextPlacement === 'docked' && oracleDockAvailable
            ? 'docked'
            : 'overlay'
        if (nextEffectivePlacement === 'overlay' && fromSessionComposer) {
          setOracleFocusRequest((request) => request + 1)
        }
        return
      }
      if (isEditableTarget(event.target)) {
        return
      }
      event.preventDefault()
      switch (pressed.id) {
        case 'nextSession':
          stepSession(1)
          return
        case 'previousSession':
          stepSession(-1)
          return
        case 'toggleKnowledge':
          toggleKnowledgePanel(true)
          return
        case 'expandKnowledge':
          toggleKnowledgeExpanded(true)
          return
        // The status line is the usual way in, but it is a display preference
        // and can be turned off while background tasks keep running, so the
        // panel needs a way in that does not depend on what is on screen.
        case 'backgroundTasks':
          openBackgroundTasks()
          return
      }
    }
  })

  useEffect(() => {
    const handler = (event: globalThis.KeyboardEvent) => {
      appShortcutRef.current(event)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    writeStored(
      'agentic-remote:knowledge-session-positions',
      JSON.stringify(knowledgePositions),
    )
  }, [knowledgePositions])

  // What is being typed has changed, so the menu is offering something else
  // and is worth seeing again.
  useEffect(() => {
    setCommandMenuDismissed(false)
  }, [commandQuery, selectedKey])

  useEffect(() => {
    writeStored(
      shortcutsStorageKey,
      JSON.stringify(shortcutOverrides),
    )
  }, [shortcutOverrides])

  // The panel belongs to the session, so what it was reading is recorded
  // against that session rather than globally.
  useEffect(() => {
    // Only the session whose position has already been restored may record
    // one, or selecting a session would immediately overwrite its saved
    // location with whatever the previous session was reading.
    if (
      !knowledgeHydrated.current ||
      !selectedKey ||
      !activeRootId ||
      !sessionRootReady ||
      sessionRootUnavailable ||
      (hasSelectedSession && activeRootId !== expectedKnowledgeRootId) ||
      knowledgeRestoredKey.current !== selectedKey
    ) {
      return
    }
    setKnowledgePositions((current) => {
      const existing = current[selectedKey]
      const next: KnowledgePosition = {
        rootId: activeRootId,
        ...(sessionKnowledgeBasePath === knowledgeRootPath
          ? {}
          : { rootPath: sessionKnowledgeBasePath }),
        path: knowledgePath,
        file: knowledgeFile?.path,
      }
      return existing &&
        existing.rootId === next.rootId &&
        normalizeKnowledgeRelativePath(existing.rootPath) ===
          sessionKnowledgeBasePath &&
        existing.path === next.path &&
        existing.file === next.file
        ? current
        : { ...current, [selectedKey]: next }
    })
  }, [
    activeRootId, expectedKnowledgeRootId, knowledgeFile?.path, knowledgePath,
    hasSelectedSession, selectedKey, sessionKnowledgeBasePath,
    sessionRootReady, sessionRootUnavailable,
  ])

  // Reopening a session with its panel open restores what that session was
  // reading, instead of whatever the previously selected session left behind.
  // Refreshed after every render so the restore below always sees the newest
  // reader position and loaders without re-running on each of them.
  useEffect(() => {
    knowledgePositionsRef.current = knowledgePositions
    dictationStatusRef.current = liveDictation.status
    // The offset is applied when the restore that asked for it finishes, so it
    // lands on the branch it belongs to rather than on a loading placeholder.
    applyKnowledgeScrollRef.current = (key: string) => {
      const remembered = knowledgeScrollTops.current[key]
      if (remembered === undefined) {
        return
      }
      requestAnimationFrame(() => {
        const node = knowledgeTreeRef.current
        if (
          node &&
          knowledgeTreeVisible(node) &&
          key === knowledgePanelKey
        ) {
          node.scrollTop = remembered
        }
      })
    }
    forgetKnowledgeSessionRef.current = forgetKnowledgeSession
    moveKnowledgeSessionRef.current = moveKnowledgePosition
    migrateSessionStateRef.current = migrateSessionState
    restoreFailedPromptRef.current = restoreFailedPrompt
    followReplacementsRef.current = followReplacements
    loadKnowledgeFolderRef.current = loadKnowledgeFolder
    restoreKnowledgeRef.current = (position, key, sameViewOwner) => {
      const rootId = position.rootId
      if (!rootId) {
        return
      }
      const token = ++knowledgeRequest.current
      const current = () => token === knowledgeRequest.current
      void (async () => {
        try {
          // A file handoff hides the phone reader, not its document. Rebuilding
          // an unchanged view would discard its scroll, anchor and raw mode.
          if (
            sameViewOwner &&
            activeRootId === rootId &&
            knowledgePath === (position.path || knowledgeRootPath) &&
            knowledgeFile?.path === position.file &&
            knowledgeFile
          ) {
            if (
              !(await reloadKnowledgeFile(
                rootId,
                knowledgeFile.path,
                token,
              ))
            ) {
              return
            }
            applyKnowledgeScrollRef.current(key)
            return
          }
          const switchedRoot = rootId !== activeRootId
          let loadedRoot: KnowledgeFolders | undefined
          if (switchedRoot) {
            loadedRoot = await selectRoot(rootId, true)
            if (!loadedRoot) return
          } else if (
            // The root is already active, but its listing may be missing or
            // have failed, and skipping every loader would call that restored.
            !knowledgeFolders[knowledgeRootPath]?.listing
          ) {
            const listing = await loadKnowledgeFolder(rootId, knowledgeRootPath)
            if (!listing) return
            loadedRoot = { ...knowledgeFolders, [knowledgeRootPath]: { listing, loading: false } }
          }
          if (!current()) {
            return
          }
          // The remembered position names a folder even when that folder is
          // the root, and going there is what leaves the previous session's
          // folder behind. Skipping the navigation because there is nowhere
          // to descend to would keep that folder on screen, and the reader's
          // next move would then save it under this session.
          if (
            !(await openKnowledgeFolder(
              position.path || knowledgeRootPath,
              rootId,
              true,
              // Use the listings fetched for this root, never the old closure's
              // cache. An empty override would fetch the new root twice.
              loadedRoot,
            ))
          ) {
            return
          }
          if (!current()) {
            return
          }
          if (
            position.file &&
            !(await openKnowledgeFile(position.file, rootId, true))
          ) {
            return
          }
          if (!current()) {
            return
          }
          applyKnowledgeScrollRef.current(key)
        } finally {
          if (current()) {
            // The attempt is over either way: recording is handed back so the
            // reader's next choice becomes this session's position, and a
            // failure is retried when the panel is reopened.
            knowledgeRestoredKey.current = key
            knowledgeRestoreStartedKey.current = undefined
          }
          if (current() && knowledgePendingScrollKey.current === key) {
            // Released on success, failure, and an empty branch alike, or
            // recording would stay suppressed for good.
            knowledgePendingScrollKey.current = undefined
          }
        }
      })()
    }
  })

  // An open panel with an active root always ends up with a root listing. The
  // startup load can be superseded by a session change, and a superseded load
  // writes nothing, so without this the tree could sit blank until the root
  // was picked again by hand.
  useEffect(() => {
    const root = knowledgeFolders[knowledgeRootPath]
    if (
      knowledgeMode === 'hidden' ||
      loading ||
      !activeRootId ||
      (hasSelectedSession && (!sessionRootReady || sessionRootUnavailable || activeRootId !== expectedKnowledgeRootId)) ||
      root?.listing !== undefined ||
      root?.error !== undefined
    ) {
      return
    }
    // A superseded load leaves the entry marked loading with nothing on the
    // way, so waiting for it would wait for ever. Only a listing or a
    // reported failure counts as settled.
    if (
      root?.loading &&
      knowledgeRootLoadGeneration.current === knowledgeRequest.current
    ) {
      return
    }
    knowledgeRootLoadGeneration.current = knowledgeRequest.current
    void loadKnowledgeFolderRef.current(activeRootId, knowledgeRootPath)
    // `selectedKey` is what supersedes a load: the discarded reply changes no
    // state, so without it nothing would bring this effect back to notice.
  }, [
    activeRootId, expectedKnowledgeRootId, knowledgeFolders, knowledgeMode, loading,
    hasSelectedSession, selectedKey, sessionRootReady, sessionRootUnavailable,
  ])

  // Knowledge work belongs to the session that asked for it. Changing session
  // abandons all of it, whatever the decision below then chooses to do: a file
  // read left in flight would otherwise surface, and be saved, under the
  // session that replaced its owner.
  useLayoutEffect(() => {
    if (knowledgeOwnerKey.current === knowledgePanelKey) {
      return
    }
    if (knowledgeOwnerKey.current !== undefined) {
      knowledgeRequest.current += 1
      knowledgePendingScrollKey.current = undefined
      knowledgeRestoreStartedKey.current = undefined
      knowledgeRestoredKey.current = undefined
      setKnowledgeLoading(false)
      setKnowledgeFile(undefined)
      setKnowledgeFragment(undefined)
    }
    knowledgeOwnerKey.current = knowledgePanelKey
  }, [knowledgePanelKey])

  useEffect(() => {
    // No early return here: a restore belonging to a session that is no longer
    // selected has to be abandoned even when the panel is closed or the
    // session is gone, or it lands on whatever is selected next. The decision
    // covers those cases, so this only carries it out.
    // The decision itself lives in `knowledge-restore.ts`, where it can be
    // tested directly.
    // Owner changes were cancelled by the layout effect. Wait for this
    // session's metadata only while open; closing must still reset a restore.
    if (hasSelectedSession && knowledgeActive && !sessionRootReady) return
    const position = selectedKey ? resolvedKnowledgePosition : undefined
    const action = knowledgeRestoreAction({
      selectedKey,

      panelOpen: knowledgeActive,
      rootsLoaded: roots.length > 0,
      remembered: position,
      rememberedRootExists: !sessionRootUnavailable && roots.some((root) => root.id === position?.rootId),
      restoredKey: knowledgeRestoredKey.current,
      runningKey: knowledgeRestoreStartedKey.current,
      viewOwner: knowledgeViewOwnerKey.current,
    })

    if (action.kind === 'none') {
      return
    }
    if (action.kind === 'reset') {
      // The panel closed, ending the episode: abandon anything running and
      // stop counting the session as handled, so reopening retries.
      knowledgeRequest.current += 1
      knowledgePendingScrollKey.current = undefined
      knowledgeRestoreStartedKey.current = undefined
      knowledgeRestoredKey.current = undefined
      setKnowledgeLoading(false)
      return
    }
    if (action.kind === 'cancel' || action.kind === 'cancel-and-settle') {
      // The abandoned restore's own cleanup can no longer run, so its state is
      // settled here.
      knowledgeRequest.current += 1
      knowledgePendingScrollKey.current = undefined
      knowledgeRestoreStartedKey.current = undefined
      setKnowledgeLoading(false)
      if (action.kind === 'cancel-and-settle' && selectedKey) {
        knowledgeRestoredKey.current = selectedKey
      }
      return
    }
    if (action.kind === 'settle') {
      // A session with nothing to restore must not be left showing the
      // document belonging to the session that was open before it. Only a
      // handover clears the reader: on the first load there is no previous
      // session, and the position restored from storage stands.
      // The view owner survives closing the panel, while the handled marker
      // is reset by it. Asking the owner is what still catches a document
      // left behind by the session that was open before this one.
      const handover =
        knowledgeViewOwnerKey.current !== undefined &&
        knowledgeViewOwnerKey.current !== selectedKey
      if (selectedKey) {
        knowledgeRestoredKey.current = selectedKey
        knowledgeViewOwnerKey.current = selectedKey
      }
      if (handover) {
        setKnowledgeFile(undefined)
      }
      return
    }
    knowledgeRequest.current += 1
    knowledgePendingScrollKey.current = action.key
    knowledgeRestoreStartedKey.current = action.key
    const sameViewOwner = knowledgeViewOwnerKey.current === action.key
    if (!sameViewOwner) {
      // Whatever is on screen belongs to another session, so it goes before
      // this one's content arrives — and stays gone if the remembered
      // position names no document.
      setKnowledgeFile(undefined)
    }
    knowledgeViewOwnerKey.current = action.key
    setKnowledgeLoading(false)
    restoreKnowledgeRef.current(action.position, action.key, sameViewOwner)
  }, [
    knowledgeActive, hasSelectedSession, selectedKey, roots,
    resolvedKnowledgePosition, sessionRootReady, sessionRootUnavailable,
  ])

  useEffect(() => {
    if (
      !locationKnowledgeTarget ||
      locationKnowledgeTarget.key !== selectedKey ||
      knowledgeViewOwnerKey.current !== selectedKey ||
      knowledgeRestoredKey.current !== selectedKey ||
      knowledgeFile?.path !== locationKnowledgeTarget.file
    ) {
      return
    }
    setLocationKnowledgeTarget((current) =>
      current?.key === locationKnowledgeTarget.key &&
      current.file === locationKnowledgeTarget.file
        ? undefined
        : current,
    )
  }, [knowledgeFile?.path, locationKnowledgeTarget, selectedKey])

  // Reopening the panel puts the tree back where it was left, so switching
  // between a session and its files does not lose the reader's place.
  useLayoutEffect(() => {
    const node = knowledgeTreeRef.current
    const key = knowledgePanelKey
    if (!node || knowledgeMode === 'hidden' || !knowledgeTreeVisible(node)) {
      return
    }
    const remembered = knowledgeScrollTops.current[key]
    if (remembered !== undefined) {
      // A row that has the focus stays in view over the remembered offset,
      // as when a file focused in the phone drawer moves into the side panel.
      const keepFocusInView = () => {
        const active = document.activeElement
        if (active instanceof HTMLElement && active !== node && node.contains(active)) {
          active.scrollIntoView?.({ block: 'nearest' })
        }
      }
      node.scrollTop = remembered
      keepFocusInView()
      // The tree grows as folders finish loading, so the offset is applied
      // again once that layout settles.
      requestAnimationFrame(() => {
        if (knowledgeTreeVisible(node)) {
          node.scrollTop = remembered
          keepFocusInView()
        }
      })
    }
    const record = () => {
      // A hidden or detached tree reports 0, which would erase the position
      // it is supposed to keep; the cleanup below runs after React has
      // already removed the node. A tree still waiting for its session's
      // content would record the outgoing session's offset.
      if (
        knowledgeTreeVisible(node) &&
        !knowledgePendingScrollKey.current
      ) {
        knowledgeScrollTops.current[key] = node.scrollTop
      }
    }
    node.addEventListener('scroll', record, { passive: true })
    return () => {
      record()
      node.removeEventListener('scroll', record)
    }
  }, [knowledgeMode, knowledgePanelKey, sidebarOpen, sidebarView, v2Desktop])


  // An older build remembered one position for the whole app. It becomes the
  // first session's own position once there is a session to attribute it to,
  // and is then gone: nothing writes it again, so it can never resurface under
  // a session it did not belong to.
  useEffect(() => {
    if (legacyKnowledgeAdopted.current || !selectedKey) {
      return
    }
    legacyKnowledgeAdopted.current = true
    const legacy = restoredKnowledge.current
    restoredKnowledge.current = {}
    clearStored('agentic-remote:knowledge-position')
    if (
      !legacy.rootId ||
      knowledgePositionsRef.current[selectedKey] ||
      // A link names the session to open, which says nothing about the one
      // the position was left in. Guessing would show one session's document
      // under another, so it is dropped rather than misfiled.
      openedFromLink.current
    ) {
      return
    }
    // The session was settled as having nothing to restore before this ran,
    // so that verdict is withdrawn along with the position it was missing.
    if (knowledgeRestoredKey.current === selectedKey) {
      knowledgeRestoredKey.current = undefined
    }
    setKnowledgePositions((current) => ({
      ...current,
      [selectedKey]: {
        rootId: legacy.rootId,
        path: legacy.path,
        file: legacy.file,
      },
    }))
  }, [selectedKey])

  const loadKnowledgeRoots = useCallback(async () => {
    const request = ++knowledgeCatalogRequest.current
    const lifetimes = new Map(knowledgeComputerLifetimes.current)
    const before = new Map(rootsRef.current.map((root) => [root.id, root]))
    let loaded: KnowledgeRoot[]
    try {
      loaded = await listKnowledgeRoots()
    } catch (caught) {
      if (request !== knowledgeCatalogRequest.current) return
      throw caught
    }
    if (request !== knowledgeCatalogRequest.current) return
    const live = loaded.filter((root) =>
      !forgottenComputers.current.has(root.computerId) &&
      !removedKnowledgeRoots.current.has(root.id) &&
      (lifetimes.get(root.computerId) || 0) ===
        (knowledgeComputerLifetimes.current.get(root.computerId) || 0))
    // Bindings and local additions can teach us a root while this snapshot is
    // in flight. Keep those newer entries, but never revive a known removal.
    const changed = rootsRef.current.filter((root) => before.get(root.id) !== root)
    const changedIds = new Set(changed.map((root) => root.id))
    const liveIds = new Set(live.map((root) => root.id))
    for (const id of before.keys()) {
      if (!liveIds.has(id) && !changedIds.has(id)) markKnowledgeRootRemoved(id)
    }
    const reconciled = [...changed, ...live.filter((root) => !changedIds.has(root.id))]
    setRoots(reconciled)
    setKnowledgeRootsLoaded(true)
    if (!knowledgeHydrated.current && !selectedKeyStateRef.current) {
      const root = reconciled.find((entry) => entry.id === restoredKnowledge.current.rootId) || reconciled[0]
      setActiveRootId(root?.id)
    }
    knowledgeHydrated.current = true
  }, [markKnowledgeRootRemoved, setRoots])

  useEffect(() => {
    void loadKnowledgeRoots().catch((caught: unknown) =>
      setError(caught instanceof Error ? caught.message : String(caught)))
    return () => { knowledgeCatalogRequest.current += 1 }
  }, [loadKnowledgeRoots])

  useEffect(
    () => () => {
      if (recordingStartupRef.current) recordingStartupRef.current.cancelled = true
      letGo()
      discardRecordingRef.current = true
      void recordingKeptRef.current?.leave()
      recordingMicrophoneRef.current?.release(false)
      if (recordingTimerRef.current !== undefined) {
        window.clearInterval(recordingTimerRef.current)
      }
      const recorder = mediaRecorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop()
      }
    },
    [],
  )
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const sessionListSensors = useSessionListSensors()
  // Spoken while a row is carried through the list: names, never ids.
  const sessionListAccessibility = useMemo(() => ({
    announcements: sessionListAnnouncements((id) => {
      const [kind, ...rest] = id.split(':')
      const key = rest.join(':')
      if (kind === 'session') return sessions.find((session) => sessionKey(session) === key)?.title
      if (kind === 'computer') return computers.find((computer) => computer.id === key)?.name
      const category = sessionCategories.categories.find((entry) => entry.id === key)
      return category ? `the ${category.name} category` : undefined
    }),
  }), [sessions, computers, sessionCategories.categories])
  const dialogCategory = categoryDialog && 'categoryId' in categoryDialog
    ? sessionCategories.categories.find((category) => category.id === categoryDialog.categoryId)
    : undefined
  // A category deleted on another device takes its open dialog with it.
  const categoryDialogOpen = categoryDialog?.kind === 'create' || Boolean(dialogCategory)

  useEffect(() => {
    if (computers.length === 0) {
      return
    }
    // Only append what this browser can see. Pruning belongs to the hub, which
    // is told when a session is actually deleted: a listing that is filtered,
    // still loading, or missing an offline computer's sessions is not evidence
    // that anything was removed, and dropping keys here would delete another
    // device's arrangement.
    setSessionOrder((current) => {
      const next = { ...current }
      let changed = false
      for (const computer of computers) {
        const existing = next[computer.id] || []
        const missing = sessions
          .filter((session) => session.computerId === computer.id)
          .map(sessionKey)
          .filter((key) => !existing.includes(key))
        if (missing.length === 0) continue
        next[computer.id] = [...existing, ...missing]
        changed = true
      }
      return changed ? next : current
    })
  }, [computers, sessions])

  // The hub is the source of truth for the session order, so nothing writes
  // agentic-remote:session-order any more. The existing value is read once at
  // startup and offered to an empty hub as a bootstrap.
  const syncSessionOrder = useCallback(async () => {
    try {
      let snapshot = await fetchSessionOrder()
      // Discovery appends on its own, so a non-empty hub order is not proof a
      // migration ran; the hub reports whether it ever took one.
      if (!snapshot.bootstrapped) {
        const legacy = readStoredOrder<Record<string, string[]>>(
          'agentic-remote:session-order',
          {},
        )
        if (Object.keys(legacy).length > 0) {
          snapshot = await bootstrapSessionOrder(legacy)
        }
      }
      applySessionOrderSnapshot(snapshot)
    } catch {
      // Rendering falls back to the order this browser already held. The next
      // committed change or reconnect replaces it.
    }
  }, [applySessionOrderSnapshot])
  const syncSessionOrderRef = useRef(syncSessionOrder)
  syncSessionOrderRef.current = syncSessionOrder

  useEffect(() => {
    void syncSessionOrder()
  }, [syncSessionOrder])

  useEffect(() => {
    void syncSessionCategoriesRef.current()
  }, [])

  // Reading the session on screen. Opening it, coming back to the app with it
  // open, or its turn ending while you watch each leave an intent to read it;
  // settling that intent is what tells the hub. Oracle's reads and anything
  // else in the background never get here.
  requestReadRef.current = (key) => {
    if (document.visibilityState !== 'visible') return
    readIntentRef.current = { key, until: Date.now() + READ_INTENT_MS }
    settleReadIntentRef.current()
  }
  settleReadIntentRef.current = () => {
    // A hold only keeps an unread mark you made. Once the hub shows none --
    // the save was refused, or another device read it -- there is nothing
    // left to keep, and the open session is read as usual again.
    const held = unreadHoldRef.current
    if (held && !unreadSavesRef.current.has(held) && !unreadSessionKeysRef.current.has(held)) {
      unreadHoldRef.current = undefined
    }
    const intent = readIntentRef.current
    if (!intent) return
    const open = selectedRef.current
    if (Date.now() > intent.until || (open && sessionKey(open) !== intent.key)) {
      readIntentRef.current = undefined
      return
    }
    if (
      !open ||
      document.visibilityState !== 'visible' ||
      unreadHoldRef.current === intent.key ||
      // A save in flight settles this again once the hub answers it.
      unreadSavesRef.current.has(intent.key) ||
      !unreadSessionKeysRef.current.has(intent.key)
    ) return
    readIntentRef.current = undefined
    changeSessionUnread(open, false, false)
  }
  useEffect(() => {
    // Opening another session ends the hold on the last one.
    unreadHoldRef.current = undefined
    readIntentRef.current = undefined
    if (selectedKey) {
      stayInSessionListRef.current = false
      readLaterRequestRef.current = undefined
      readLaterFocusRef.current = undefined
      requestReadRef.current(selectedKey)
    }
  }, [selectedKey])
  const selectedTurnRef = useRef<{ key?: string; status?: SessionStatus }>({})
  useEffect(() => {
    const key = selected ? sessionKey(selected) : undefined
    const previous = selectedTurnRef.current.key === key
      ? selectedTurnRef.current.status
      : undefined
    selectedTurnRef.current = { key, status: selected?.status }
    if (key && selected && turnEnded(previous, selected)) requestReadRef.current(key)
    // Otherwise the open session may only now have arrived for an intent.
    else settleReadIntentRef.current()
  }, [selected])
  useEffect(() => {
    const returned = () => {
      if (document.visibilityState !== 'visible') return
      unreadHoldRef.current = undefined
      const key = selectedKeyStateRef.current
      if (key) requestReadRef.current(key)
    }
    document.addEventListener('visibilitychange', returned)
    return () => document.removeEventListener('visibilitychange', returned)
  }, [])

  function durableComposerDraft(key: string, draft: ComposerDraft): ComposerDraft {
    const history = composerHistoryRef.current[key]
    return history
      ? { ...draft, text: history.draft, pastes: history.draftPastes }
      : draft
  }

  function persistComposerDrafts(allDrafts: ComposerDrafts): ComposerPersistenceResult {
    if (composerInitialReadFailure.current) {
      return { ok: false, error: composerInitialReadFailure.current }
    }
    // A session still starting is lost with the page, so nothing of it is
    // saved for a page that could never show it again.
    const drafts = Object.keys(allDrafts).some(isPendingSessionKey)
      ? Object.fromEntries(
          Object.entries(allDrafts).filter(([key]) => !isPendingSessionKey(key)),
        )
      : allDrafts
    try {
      // Admission and receipts must fail visibly, unlike best-effort settings.
      const snapshot = readComposerStorageSnapshot()
      let receipts = snapshot.receipts
      composerAcceptanceReceipts.current = [...receipts]
      if (receipts.length > 0) {
        receipts = receipts.filter((receipt) =>
          Object.entries(snapshot.drafts).some(([key, draft]) =>
            draft?.pendingSubmission &&
            hasComposerAcceptanceReceipt([receipt], key, draft.pendingSubmission),
          ),
        )
      }
      for (const [key, draft] of [
        ...Object.entries(composerDraftsRef.current),
        ...Object.entries(drafts),
      ]) {
        const pending = draft.pendingSubmission
        if (!pending?.accepted) {
          continue
        }
        // A preview has no acknowledgement: its hidden recovery still owns
        // that token. An accepted recovery detaches it even if storage fails.
        const acknowledged = pending.acknowledgesFailure
        if (acknowledged !== undefined) {
          if (restoredDraftStamps.current[key] === acknowledged) {
            const { [key]: _stamp, ...stamps } = restoredDraftStamps.current
            const { [key]: _content, ...contents } = restoredDraftContents.current
            restoredDraftStamps.current = stamps
            restoredDraftContents.current = contents
            composerRecoveryStorageDirty.current = true
          }
        }
        if (!hasComposerAcceptanceReceipt(receipts, key, pending)) {
          if (receipts.length >= composerAcceptanceReceiptLimit) {
            throw new Error('Browser acceptance receipt storage is full; keep this tab open')
          }
          receipts.push({ key: pending.originKey || key, id: pending.id })
        }
      }
      // The existing generation marker remains non-null and is still "1"
      // when empty. Receipts contain only bounded identities, never payloads.
      if (receipts.length > composerAcceptanceReceiptLimit) {
        throw new Error('Browser acceptance receipt storage is full; keep this tab open')
      }
      localStorage.setItem(
        composerDraftsGenerationKey,
        receipts.length > 0 ? JSON.stringify({ version: 1, accepted: receipts }) : '1',
      )
      composerAcceptanceReceipts.current = receipts
      if (composerRecoveryStorageDirty.current) {
        localStorage.setItem(
          'agentic-remote:composer-draft-failures',
          JSON.stringify(restoredDraftStamps.current),
        )
        localStorage.setItem(
          'agentic-remote:composer-draft-recovered',
          JSON.stringify(restoredDraftContents.current),
        )
        composerRecoveryStorageDirty.current = false
      }
      const durable = reconcileAcceptedComposerDrafts(
        Object.fromEntries(
          Object.entries(drafts).map(([key, draft]) => [
            key,
            durableComposerDraft(key, draft),
          ]),
        ),
        receipts,
        true,
      )
      const legacy = JSON.stringify(
        Object.fromEntries(
          Object.entries(durable).map(([key, draft]) => {
            const recoverable = recoverPendingComposerDraft(draft)
            return [key, expandComposerPastes(recoverable.text, recoverable.pastes)]
          }),
        ),
      )
      // Install new ownership before exposing its compatibility text, and
      // retire old ownership only after the old text has been removed.
      for (const [storageKey, pendingOnly] of [
        [queuedEditsStorageKey, false],
        [queuedDispatchPendingStorageKey, true],
      ] as const) {
        const savedOwners = storageKey === queuedEditsStorageKey
          ? snapshot.queuedEdits
          : snapshot.queuedDispatches
        writeQueuedEditOwners(storageKey, {
          ...savedOwners,
          ...queuedEditOwners(composerDraftsRef.current, pendingOnly),
          ...queuedEditOwners(drafts, pendingOnly),
        })
      }
      // During retirement, keep the pending identity in v2 until its legacy
      // copy is clean. Otherwise a failed legacy write would resurrect an
      // accepted payload with no pending identity left to match to its receipt.
      if (receipts.length > 0) {
        localStorage.setItem('agentic-remote:composer-drafts', legacy)
        localStorage.setItem(composerDraftsStorageKey, JSON.stringify(durable))
      } else {
        localStorage.setItem(composerDraftsStorageKey, JSON.stringify(durable))
        localStorage.setItem('agentic-remote:composer-drafts', legacy)
      }
      writeQueuedEditOwners(queuedEditsStorageKey, queuedEditOwners(durable))
      writeQueuedEditOwners(queuedDispatchPendingStorageKey, queuedEditOwners(durable, true))
      const unresolved = Object.fromEntries(
        Object.entries(durable)
          .filter(([, draft]) => draft.unresolvedPastes?.length)
          .map(([key, draft]) => [
            key,
            draft.unresolvedPastes!.map((paste) => ({
              ...paste,
              unresolved: true,
            })),
          ]),
      )
      // Keep unresolved copies readable by older builds, but retire only
      // copies the user has explicitly inserted or discarded.
      if (Object.keys(unresolved).length > 0) {
        localStorage.setItem(
          'agentic-remote:composer-pastes',
          JSON.stringify(unresolved),
        )
      } else {
        localStorage.removeItem('agentic-remote:composer-pastes')
      }
      return { ok: true }
    } catch (caught) {
      if (caught instanceof ComposerStorageFormatError) {
        composerInitialReadFailure.current = composerReadFailureMessage(caught)
        return { ok: false, error: composerInitialReadFailure.current }
      }
      return {
        ok: false,
        error: caught instanceof Error
          ? `${caught.name}: ${caught.message}`
          : String(caught),
      }
    }
  }

  function reportComposerStorageFailure(
    error: string,
    admissionBlocked = false,
    originalRestored = false,
  ) {
    setComposerStorageError(
      `${admissionBlocked ? 'Message was not sent. ' : ''}` +
      `Draft changes could not be saved (${error}). ` +
      (originalRestored
        ? 'Your original draft is still editable. Retry sending when storage is available.'
        : 'Your text is still editable. Keep this page open and copy it before reloading; the saved copy may be out of date.'),
    )
  }

  useEffect(() => {
    composerMounted.current = true
    updateComposerDrafts([], (current) => ({ ...current }))
    return () => { composerMounted.current = false }
  }, [])

  useEffect(() => {
    const handleUpdate = (event: Event) => {
      setUpdateRegistration(
        (event as CustomEvent<ServiceWorkerRegistration>).detail,
      )
      setUpdateToastDismissed(false)
    }
    window.addEventListener(PWA_UPDATE_EVENT, handleUpdate)
    return () => window.removeEventListener(PWA_UPDATE_EVENT, handleUpdate)
  }, [])

  useEffect(() => {
    let active = true
    // The first load takes a generation like every other refresh: the socket
    // opening starts one of its own, and without this the slower of the two
    // applies last and reinstates whatever the newer one already replaced.
    const asked = ++snapshotGeneration.current
    const startedAtSequence = eventSequenceRef.current
    void Promise.all([listSessionListing(), listComputers()])
      .then(([listing, loadedComputers]) => {
        if (!active) {
          return
        }
        clearSessionLoadError()
        // A Retry that loaded refreshes once, as the list's Refresh does: the
        // line's reasons are that refresh's to clear or say again.
        if (sessionLoadAttempt > 0) queueMicrotask(refreshAuthoritative)
        const whole = asked > snapshotApplied.current
        const { accepts } = fenceSessionSnapshot(listing, loadedComputers, startedAtSequence, asked, whole)
        const answeredIds = listing.answeredComputerIds.filter(accepts)
        // Overtaken as a whole is not overtaken for every computer. A refresh
        // that came back first without reaching a node has said nothing about
        // it, and discarding this answer threw away the only word anyone had
        // -- the returning client's own sessions, on first load.
        const mine = answeredIds.filter(
          (id) => asked > (computerSnapshotApplied.current.get(id) || 0),
        )
        if (!whole && !mine.length) {
          return
        }
        if (whole) {
          snapshotApplied.current = asked
        }
        const loadedSessions = listing.sessions.filter((session) => accepts(session.computerId))
        latestListing.current = Math.max(latestListing.current, asked)
        for (const id of answeredIds) {
          if (asked > (authoritativeNow.current.get(id) || 0)) {
            authoritativeNow.current.set(id, asked)
          }
        }
        for (const id of mine) {
          computerSnapshotApplied.current.set(id, asked)
        }
        if (!whole) {
          // Only the computers nobody newer reached.
          const speaksFor = new Set(mine)
          const merge = (current: ManagedSession[]) => {
            let merged = current
            for (const session of loadedSessions) {
              if (speaksFor.has(session.computerId)) {
                merged = upsertSession(merged, session)
              }
            }
            return merged
          }
          const merged = merge(sessionsRef.current)
          sessionsRef.current = merged
          setSessions(merge)
          recordReplacementLinks(loadedSessions)
          claimReplacedSessions(merged)
          return
        }
        // Events that arrived while this was in flight describe those sessions
        // more recently than it does. A session cleared again in that window
        // is only still here because the answer predates its removal, and
        // following its lineage would move state into a session that is
        // already gone, where its own replacement never looks.
        const reconcile = (existingSessions: ManagedSession[]) => {
          let reconciled = sortSessions(
            carrySnapshotTranscripts(loadedSessions, existingSessions).filter(
              (session) =>
                (sessionEventSequenceRef.current.get(sessionKey(session)) ||
                  0) <= startedAtSequence &&
                (computerEventSequenceRef.current.get(session.computerId) ||
                  0) <= startedAtSequence,
            ),
          )
          for (const existing of existingSessions) {
            reconciled = upsertSession(reconciled, existing)
          }
          return reconciled
        }
        const reconciled = reconcile(sessionsRef.current)
        setSessions(reconcile)
        // Every session the response named, including the ones reconciliation
        // rejected. A session that was cleared again while this was in flight
        // is dropped from the list, but what it replaced is still true, and
        // without it a deep link to its ancestor has no way through.
        recordReplacementLinks(loadedSessions)
        claimReplacedSessions(reconciled)
        // A live removal can arrive before this list does, so the address may
        // name a session that has already been replaced, possibly more than
        // once. Falling through to `sessions[0]` would open something the
        // reader never asked for.
        // Resolved and looked for in the reconciled list, not the response.
        // A clear announced while this request was in flight leaves the
        // replacement out of the response entirely, and searching the stale
        // list finds nothing and falls through to an unrelated conversation.
        applyInitialSelection(
          reconciled,
          new Set(answeredIds),
        )
      })
      .catch((caught: unknown) => {
        if (!active) return
        // An installed app restarted on unlock fails here first, so this names the cause too.
        const message = firstLoadErrorMessage(caught)
        setSessionLoadError(message)
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [sessionLoadAttempt, upsertSession])

  useEffect(() => {
    if (loading) {
      return
    }
    // An upsert can settle the pending ref before this render's fallback runs.
    // Its session membership must come from the same latest snapshot.
    setSelectedKey((current) =>
      // Respect an intentional return to the list as well as a pending startup choice.
      !current && (stayInSessionListRef.current || initialChoiceWaiting.current)
        ? current
      // A session still starting is open until it exists or is discarded.
      : isPendingSessionKey(current)
        ? pendingSessionCreationsRef.current.some((pending) => pending.id === current)
          ? current
          : fallbackSessionKey(sessionsRef.current, closingSessionsRef.current)
        : current &&
      (sessionsRef.current.some((session) => sessionKey(session) === current) ||
        pendingReplacements.current.has(current) ||
        clearingSessions.current.has(current) ||
        // A refresh can briefly omit the session that owns an active
        // submission. Keep its identity selected until the response or live
        // upsert puts it back; choosing the first row here loses the message
        // and the work that follows it to the reader.
        ((submissionsInFlight.current.has(current) ||
          submissionAnchors.current.has(current)) &&
          !removedSessions.current.has(current)) ||
        // Its computer did not answer the most recent time it was asked, so
        // nobody has said this session is not there. Moving the reader off it
        // sends them somewhere they never asked for, and the session arriving
        // later only redirects a reader still sitting where the address put
        // them.
        //
        // The latest word, not whether the computer has ever spoken: one that
        // answered an hour ago and cannot be reached now is saying nothing
        // about a session announced in between.
        //
        // Unless it has been removed outright. A removal is somebody saying so
        // rather than a list failing to mention it, and holding the reader on
        // it left them looking at a blank conversation for good.
        ((authoritativeNow.current.get(
          current.slice(0, current.indexOf(':')),
        ) || 0) < latestListing.current &&
          !removedSessions.current.has(current)))
        ? current
        : fallbackSessionKey(sessionsRef.current, closingSessionsRef.current),
    )
    // `selectedKey` is a dependency because history can name a session that
    // has since been deleted, and that has to fall back to a real one.
  }, [clearing, loading, selectedKey, sessions])

  useEffect(() => {
    if (loading) {
      return
    }
    for (const session of sessions) {
      void loadBackgroundTasks(session).catch(() => undefined)
    }
  }, [
    computers,
    loading,
    loadBackgroundTasks,
    sessions,
  ])

  useEffect(() => {
    if (!selectedComputerId || !selectedSessionId) {
      setCommands([])
      setCommandsKey(selectedKey)
      setDrawnSessionKey('')
      return
    }
    let active = true
    setLoadingTranscript(true)
    void getSession(selectedComputerId, selectedSessionId)
      .then((session) => {
        if (active) {
          setSessions((current) => upsertSession(current, session))
          setWindowedHub(session.messagesTotal !== undefined)
          setDrawnSessionKey(`${selectedComputerId}:${selectedSessionId}`)
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
      .finally(() => {
        if (active) {
          setLoadingTranscript(false)
        }
      })
    return () => {
      active = false
    }
  }, [selectedComputerId, selectedSessionId, upsertSession])

  useEffect(() => {
    if (!selectedComputerId || !selectedSessionId) {
      return
    }
    const clearNotifications = () => {
      withdrawShellNotifications(
        sessionNotificationTags(selectedComputerId, selectedSessionId),
      )
      void clearSessionPushNotifications(
        selectedComputerId,
        selectedSessionId,
      ).catch((caught: unknown) => {
        console.warn('Unable to clear opened session notifications:', caught)
      })
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        clearNotifications()
      }
    }
    clearNotifications()
    const timers = [
      window.setTimeout(clearNotifications, 500),
      window.setTimeout(clearNotifications, 1_500),
    ]
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      for (const timer of timers) {
        window.clearTimeout(timer)
      }
    }
  }, [
    selectedComputerId,
    selectedSessionId,
    selected?.pendingUserInput?.requestId,
    selected?.status,
  ])

  useEffect(() => {
    if (!selectedComputerId || !selectedSessionId) {
      setCommands([])
      setCommandsKey(selectedKey)
      return
    }
    if (selected?.interruption || selected?.archivedAt) {
      // A retained session has no runtime to ask, and asking would start one.
      // Only local read-only resource views are offered until it is reopened.
      setCommands(sessionResourceCommands)
      setCommandsKey(selectedKey)
      return
    }
    let active = true
    void listCommands(selectedComputerId, selectedSessionId)
      .then((availableCommands) => {
        if (active) {
          const nativeCommands = availableCommands
            .filter((command) => !isSessionResourceCommandName(command.name))
            .map((command) => ({
              ...command,
              aliases: command.aliases?.filter((alias) => !isSessionResourceCommandName(alias)),
            }))
          setCommandsKey(selectedKey)
          setCommands([
            ...nativeCommands,
            ...webCommands.filter(
              (webCommand) =>
                (selected?.provider !== 'claude' || webCommand.name !== 'cwd') &&
                (webCommand.name !== 'ask' || selectedSupportsSideQuestions) &&
                !nativeCommands.some(
                  (command) => command.name === webCommand.name,
                ),
            ),
          ])
        }
      })
      .catch((caught) => {
        if (active) {
          setCommands([])
          setCommandsKey(selectedKey)
          setError((current) =>
            current ?? (caught instanceof Error ? caught.message : String(caught)))
        }
      })
    return () => {
      active = false
    }
  }, [
    selected?.provider,
    selected?.interruption,
    selected?.archivedAt,
    selectedComputerId,
    selectedSessionId,
    selectedSupportsSideQuestions,
  ])

  useEffect(() => {
    setSelectedCommandIndex(0)
  }, [commandQuery])

  useEffect(() => {
    let socket: WebSocket | undefined
    let watchdog: ReturnType<typeof watchHubEventSocket> | undefined
    let retry: number | undefined
    let stopped = false
    const visible = () => document.visibilityState === 'visible'
    let wasVisible = visible()
    let restartedAt = Number.NEGATIVE_INFINITY
    // Set while reconnects wait for the sign-in to be renewed.
    let paused = false
    let reconnectDelay = 1_000
    // One recovery loop owns the retry and notice for the whole refresh.
    let resumeSince: number | undefined
    let resumeRetry: number | undefined
    let resumeNotice: number | undefined
    let resumeDelay = 1_000
    let resumeMayBeRestarting = false
    // The error this recovery showed; it only ever replaces nothing or itself.
    let resumeError: string | undefined
    const stopResumeRetry = () => {
      if (resumeRetry !== undefined) window.clearTimeout(resumeRetry)
      if (resumeNotice !== undefined) window.clearTimeout(resumeNotice)
      resumeRetry = undefined
      resumeNotice = undefined
      resumeDelay = 1_000
    }
    const showResumeError = (message: string) => {
      const previous = resumeError
      resumeError = message
      setError((current) => current === undefined || current === previous ? message : current)
    }
    const armResumeNotice = () => {
      if (resumeSince === undefined) return
      const warn = () => {
        if (resumeSince !== undefined && !stopped && document.visibilityState === 'visible') {
          showResumeError(resumeMayBeRestarting ? HUB_RESTARTING_MESSAGE : HUB_UNREACHABLE_MESSAGE)
        }
      }
      const remaining = HUB_UNREACHABLE_GRACE_MS - (Date.now() - resumeSince)
      if (remaining <= 0) warn()
      else if (resumeNotice === undefined) resumeNotice = window.setTimeout(warn, remaining)
    }
    const clearResumeError = () => {
      if (resumeError === undefined) return
      const shown = resumeError
      resumeError = undefined
      // Only its own message: anything shown since is newer news.
      setError((current) => current === shown ? undefined : current)
    }
    const endResume = () => {
      stopResumeRetry()
      resumeSince = undefined
      resumeMayBeRestarting = false
      resumeRecoveringRef.current = false
      clearResumeError()
    }

    const refreshSnapshot = async (
      retryable: (error: unknown) => boolean,
      observeFailure: (caught: unknown) => void,
      reportListing: (failure?: PromiseRejectedResult) => void,
    ): Promise<void> => {
      // Refreshes overlap: a reconnect and a tab becoming visible can each
      // start one. Without a generation the slower response applies last and
      // reinstates whatever the newer one already replaced, including a
      // session that has since been cleared away.
      //
      // Numbered when asked for, applied only if nothing newer has already
      // landed. A refresh that fails never applies, so it cannot cancel a
      // load that succeeded, and one that stalls cannot overwrite an answer
      // that was asked for after it.
      const asked = ++snapshotGeneration.current
      // Authority is per computer, so being overtaken is too. A newer refresh
      // that could not reach a node has said nothing about it, and discarding
      // this answer wholesale threw away the only word anyone had -- a
      // replacement it had just discovered was never in the browser at all, so
      // reconciliation could not keep it either.
      const claimGeneration = (answeredIds: string[]) => {
        const mine = answeredIds.filter(
          (id) => asked > (computerSnapshotApplied.current.get(id) || 0),
        )
        latestListing.current = Math.max(latestListing.current, asked)
        for (const id of answeredIds) {
          if (asked > (authoritativeNow.current.get(id) || 0)) {
            authoritativeNow.current.set(id, asked)
          }
        }
        for (const id of mine) {
          computerSnapshotApplied.current.set(id, asked)
        }
        if (asked > snapshotApplied.current) {
          snapshotApplied.current = asked
          return { generation: asked, whole: true, speaksFor: new Set(mine) }
        }
        return { generation: asked, whole: false, speaksFor: new Set(mine) }
      }
      const startedAtSequence = eventSequenceRef.current
      const notice = <T,>(read: Promise<T>) => read.catch((caught: unknown) => {
        observeFailure(caught)
        reportListing({ status: 'rejected', reason: caught })
        throw caught
      })
      const listings = await Promise.allSettled([notice(listSessionListing()), notice(listComputers())])
      const [sessionListing, computerListing] = listings
      if (sessionListing.status === 'rejected' || computerListing.status === 'rejected') {
        const { reason } = preferredRefreshFailure(listings, retryable)!
        throw reason
      }
      const listing = sessionListing.value
      const loadedComputers = computerListing.value
      reportListing()
      const { accepts, retired, ambiguous } = fenceSessionSnapshot(
        listing, loadedComputers, startedAtSequence, asked, asked > snapshotApplied.current,
      )
      // These follow-up reads route by computer ID, not pairing generation.
      const canRead = (id: string) => accepts(id) && !unpairedSince(id, startedAtSequence)
      const finish = async (sessions: ManagedSession[], detailFailure?: PromiseRejectedResult) => {
        const results = await Promise.allSettled(sessions.filter(({ computerId }) => canRead(computerId)).map((session) =>
          loadBackgroundTasks(session, true, false).catch((caught: unknown) => {
            observeFailure(caught)
            throw caught
          })))
        if (detailFailure) results.unshift(detailFailure)
        const failed = preferredRefreshFailure(results, retryable)
        if (failed) throw failed.reason
      }
      const answeredIds = listing.answeredComputerIds.filter(accepts)
      const claim = claimGeneration(answeredIds)
      if (!claim.whole && !claim.speaksFor.size) {
        // Overtaken, and it reached nothing the newer answer did not.
        return
      }
      const generation = claim.generation
      const loadedSessions = listing.sessions.filter((session) => accepts(session.computerId))
      const snapshotSessions = loadedSessions.filter(
        (session) =>
          (sessionEventSequenceRef.current.get(sessionKey(session)) || 0) <=
            startedAtSequence &&
          (computerEventSequenceRef.current.get(session.computerId) || 0) <=
            startedAtSequence,
      )
      const answeredFor = new Set(answeredIds)
      // Archived records are not listed. Only the one being read stays, and
      // only until its detail is checked below: a deletion event this browser
      // missed would otherwise leave it forever.
      const keepsArchivedSelection = (session: ManagedSession) =>
        Boolean(session.archivedAt) &&
        !removedSessions.current.has(sessionKey(session)) &&
        selectedRef.current !== undefined &&
        sessionKey(selectedRef.current) === sessionKey(session)
      if (!claim.whole) {
        // Only the computers this answer reached that the newer one did not.
        // Everything else in it has already been spoken for more recently.
        //
        // A proper reconciliation for those computers, not just an addition:
        // a session it does not list is one it looked for and did not find, so
        // leaving it in place kept a cleared conversation beside the one that
        // replaced it, with the draft and reading position still underneath it.
        const speaksForKeys = new Set(
          snapshotSessions
            .filter((session) => claim.speaksFor.has(session.computerId))
            .map((session) => sessionKey(session)),
        )
        const merge = (current: ManagedSession[]) => {
          let merged = current.filter(
            (session) => {
              const key = sessionKey(session)
              return (
                !claim.speaksFor.has(session.computerId) ||
                speaksForKeys.has(key) ||
                keepsArchivedSelection(session) ||
                (sessionEventSequenceRef.current.get(key) || 0) >
                  startedAtSequence ||
                ((submissionsInFlight.current.has(key) ||
                  submissionAnchors.current.has(key)) &&
                  !removedSessions.current.has(key))
              )
            },
          )
          for (const session of carrySnapshotTranscripts(snapshotSessions, current)) {
            if (claim.speaksFor.has(session.computerId)) {
              merged = upsertSession(merged, session)
            }
          }
          return merged
        }
        const merged = merge(sessionsRef.current)
        sessionsRef.current = merged
        setSessions(merge)
        const kept = new Set(merged.map((session) => sessionKey(session)))
        setSideQuestions(withoutSideQuestions((key) =>
          !kept.has(key) && claim.speaksFor.has(key.slice(0, key.indexOf(':')))))
        // What these sessions say they replaced is true whoever else answered.
        recordReplacementLinks(loadedSessions)
        claimReplacedSessions(merged)
        return finish(merged)
      }
      const reconcile = (existingSessions: ManagedSession[]) => {
        // Only rows from computers that were actually asked. A hub answers for
        // an unreachable node out of its own cache, and an in-flight node list
        // can refill that cache after a live removal, so a cached row here put
        // a cleared session back and gave stale lineage a say in selection.
        let reconciled = sortSessions(
          carrySnapshotTranscripts(snapshotSessions, existingSessions).filter(
            (session) => answeredFor.has(session.computerId),
          ),
        )
        for (const existing of existingSessions) {
          const changedAt =
            sessionEventSequenceRef.current.get(sessionKey(existing)) || 0
          // A computer that did not answer is not saying its sessions are
          // gone; nothing looked for them. Reading a cached answer as the
          // whole truth evicted sessions the browser already had, and after a
          // hub restart the cache is empty, so it removed all of them.
          if (
            changedAt > startedAtSequence ||
            keepsArchivedSelection(existing) ||
            !answeredFor.has(existing.computerId) ||
            ((submissionsInFlight.current.has(sessionKey(existing)) ||
              submissionAnchors.current.has(sessionKey(existing))) &&
              !removedSessions.current.has(sessionKey(existing)))
          ) {
            reconciled = upsertSession(reconciled, existing)
          }
        }
        return reconciled
      }
      setSessions(reconcile)
      // Lineage is followed from the sessions that survived reconciliation. A
      // snapshot session the refresh already rejected as stale may have been
      // replaced again while it was in flight, and moving state into it would
      // put it under a session that no longer exists, where the replacement
      // that took its place will never look for it. Worked out from the last
      // committed sessions rather than inside the updater, which React is free
      // to run whenever it likes.
      const reconciledForClaim = reconcile(sessionsRef.current)
      // A replacement confirmed by a snapshot is no longer pending, even if
      // its own arrival event was never seen. Left pending for good, selection
      // cleanup goes on treating it as expected and can leave nothing open.
      // A list can only speak for what it was asked after. A replacement
      // announced while this request was already in flight cannot be in the
      // answer, so its absence says nothing; one announced before it and
      // still missing has genuinely gone, and waiting for it forever leaves
      // selection treating it as on its way.
      const present = new Set(reconciledForClaim.map((s) => sessionKey(s)))
      setSideQuestions(withoutSideQuestions((key) =>
        !present.has(key) && answeredFor.has(key.slice(0, key.indexOf(':')))))
      // A hub answers for a paired computer out of its own cache when the node
      // does not reply, and says so alongside the list. Such an answer has not
      // looked at the node at all, so a replacement missing from it has not
      // been shown to be missing: settling on that let selection cleanup move
      // to an unrelated session, and the upsert that arrived afterwards had
      // nobody left to redirect. A computer that is merely offline is a
      // different thing from one whose list was never fetched, and the hub is
      // the only one that knows which happened.
      for (const key of [...pendingReplacements.current]) {
        const announcedAt = sessionEventSequenceRef.current.get(key) || 0
        if (present.has(key)) {
          pendingReplacements.current.delete(key)
          continue
        }
        const computerId = key.slice(0, key.indexOf(':'))
        if (announcedAt <= startedAtSequence && answeredFor.has(computerId)) {
          pendingReplacements.current.delete(key)
          settleAttachmentTargetWaiters(key, undefined)
        }
      }
      // As above: the links a rejected session carries are still the truth
      // about what it replaced, and they are what a deep link follows.
      recordReplacementLinks(loadedSessions)
      claimReplacedSessions(reconciledForClaim)
      // Whichever load arrives first is the one that has to answer the
      // address. The socket opening starts a refresh of its own, and when it
      // overtakes the first list — likely, because that request waits on
      // paired nodes — the startup path is discarded as stale and the deep
      // link the reader followed is replaced by whichever session sorts
      // first. Selection is only set when nothing has been chosen yet, so
      // this never moves a reader who is already somewhere.
      applyInitialSelection(reconciledForClaim, answeredFor)
      // A session that changed while the refresh was in flight is described
      // more recently by the event than by the snapshot, exactly as the two
      // reconciliations above assume. A clear moves the mute to a replacement
      // the snapshot has never heard of, so the snapshot must not speak for
      // either session.
      const changedSinceRefresh = (key: string) =>
        (sessionEventSequenceRef.current.get(key) || 0) > startedAtSequence
      const selectedAtRefresh = selectedRef.current
      // An unscoped detail read could also come from the other pairing.
      if (selectedAtRefresh && ambiguous.has(selectedAtRefresh.computerId) && !retired.has(selectedAtRefresh.computerId)) {
        return finish(reconciledForClaim)
      }
      // A replacement selected while the refresh was in flight is missing
      // from the snapshot by definition, and dropping it would jump the
      // reader to an unrelated session.
      // Removed while this refresh ran (for example, its computer was found
      // unpaired by the snapshot above): it is gone, not newly changed.
      const selectedRemovedSinceRefresh = Boolean(selectedAtRefresh &&
        (retired.has(selectedAtRefresh.computerId) ||
          (removedSessions.current.has(sessionKey(selectedAtRefresh)) && changedSinceRefresh(sessionKey(selectedAtRefresh)))))
      const selectedStillExists =
        selectedAtRefresh && !selectedRemovedSinceRefresh &&
        (snapshotSessions.some(
          (session) => sessionKey(session) === sessionKey(selectedAtRefresh),
        ) ||
          keepsArchivedSelection(selectedAtRefresh) ||
          changedSinceRefresh(sessionKey(selectedAtRefresh)) ||
          pendingReplacements.current.has(sessionKey(selectedAtRefresh)) ||
          // Its computer said nothing about it, so its absence is not news.
          // Reconciliation keeps it in the list for the same reason, and
          // moving the reader off a session that is still there is worse than
          // leaving them on one that has gone.
          !answeredFor.has(selectedAtRefresh.computerId))
      // The whole chain, not one step of it. A session cleared twice while the
      // selection was still catching up leaves the first link pointing at an
      // id that is itself gone, and selecting that opens nothing.
      const followedSelection = selectedAtRefresh
        ? followReplacements(sessionKey(selectedAtRefresh))
        : undefined
      if (
        selectedAtRefresh &&
        followedSelection &&
        followedSelection !== sessionKey(selectedAtRefresh)
      ) {
        // The session the reader was on was cleared, and its replacement is
        // already here. Falling through would look for a session that no
        // longer exists and then open an unrelated one.
        setSelectedKey(followedSelection)
      } else if (selectedAtRefresh && selectedStillExists && canRead(selectedAtRefresh.computerId)) {
        const detailStartedAtSequence = eventSequenceRef.current
        let detail: ManagedSession
        try {
          detail = await withinHubSnapshotTimeout((signal) => getSession(
            selectedAtRefresh.computerId,
            selectedAtRefresh.id,
            signal,
            { passive: true },
          ))
        } catch (caught) {
          if (!canRead(selectedAtRefresh.computerId)) return finish(reconciledForClaim)
          const goneKey = sessionKey(selectedAtRefresh)
          if (
            !(caught instanceof SubmissionError && caught.statusCode === 404) ||
            !selectedAtRefresh.archivedAt ||
            snapshotSessions.some((session) => sessionKey(session) === goneKey)
          ) {
            observeFailure(caught)
            return finish(reconciledForClaim, { status: 'rejected', reason: caught })
          }
          if (
            generation < snapshotApplied.current ||
            (sessionEventSequenceRef.current.get(goneKey) || 0) > detailStartedAtSequence
          ) {
            return
          }
          // The archived record was deleted and its removal event never
          // arrived here; the list and the detail now agree it is gone.
          removedSessions.current.add(goneKey)
          claimTombstone(goneKey)
          setSessions((current) => current.filter((session) => sessionKey(session) !== goneKey))
          if (selectedRef.current && sessionKey(selectedRef.current) === goneKey) {
            setSelectedKey(
              fallbackSessionKey(snapshotSessions, closingSessionsRef.current),
            )
          }
          return finish(reconciledForClaim.filter((session) => sessionKey(session) !== goneKey))
        }
        const detailKey = sessionKey(detail)
        if (generation < snapshotApplied.current) {
          // Checked again here, not only before the request: a newer refresh
          // starting while this was in flight has already spoken, and putting
          // this answer in would bring back a session it removed.
          return
        }
        if (!canRead(selectedAtRefresh.computerId)) return finish(reconciledForClaim)
        if (
          (sessionEventSequenceRef.current.get(detailKey) || 0) >
          detailStartedAtSequence
        ) {
          // The socket has the newer selected-session detail, but this list is
          // still the authoritative set whose background tasks need refresh.
          return finish(reconciledForClaim)
        }
        setSessions((current) => upsertSession(current, detail))
      } else if (
        selectedAtRefresh &&
        !clearingSessions.current.has(sessionKey(selectedAtRefresh)) &&
        !pendingReplacements.current.has(sessionKey(selectedAtRefresh)) &&
        !replacedInto.current.has(sessionKey(selectedAtRefresh)) &&
        // The refresh may be older than the response for a submission that is
        // still in flight. Keep the identity anchored until that response or
        // its live upsert restores the row.
        !(
          (submissionsInFlight.current.has(sessionKey(selectedAtRefresh)) ||
            submissionAnchors.current.has(sessionKey(selectedAtRefresh))) &&
          !removedSessions.current.has(sessionKey(selectedAtRefresh))
        )
      ) {
        setSelectedKey(
          fallbackSessionKey(snapshotSessions, closingSessionsRef.current),
        )
      }
      return finish(reconciledForClaim)
    }

    // Only the listing failing is a failure to load sessions. The selected
    // session's detail, Oracle and Dreamer only leave the data stale.
    const refreshAllAuthoritativeState = async (
      onSessionListFailed?: (message: string) => void,
    ) => {
      const generation = ++authoritativeRefreshGeneration.current
      const isCurrent = () => !stopped && authoritativeRefreshGeneration.current === generation
      const retryable = (caught: unknown) => isHubReadUnavailable(caught) || isHubReadTimeout(caught) ||
        (resumeSince !== undefined && isHubUnreachable(caught))
      let refused = false
      const observeFailure = (caught: unknown) => {
        if (!isCurrent() || refused || document.visibilityState !== 'visible') return
        if (!retryable(caught)) {
          if (!isHubUnreachable(caught)) {
            refused = true
            stopResumeRetry()
            clearResumeError()
          }
          return
        }
        resumeSince ??= Date.now()
        resumeMayBeRestarting ||= isHubReadUnavailable(caught) || isHubReadTimeout(caught)
        resumeRecoveringRef.current = true
        setRefreshState('stale')
        setRefreshMessage(HUB_RECONNECTING_MESSAGE)
        armResumeNotice()
      }
      if (resumeRetry !== undefined) {
        window.clearTimeout(resumeRetry)
        resumeRetry = undefined
      }
      setRefreshState('refreshing')
      setRefreshMessage(undefined)
      // Beside the snapshot, not part of it: an unreadable list of closed
      // sessions must not mark the open ones stale.
      void recentlyClosedRef.current.refresh()
      const startedAtMuteRevision = muteRevisionRef.current
      const settled = await Promise.allSettled([
        refreshSnapshot(retryable, observeFailure, (failure) => {
          if (!isCurrent()) return
          if (failure) {
            if (retryable(failure.reason) && document.visibilityState === 'visible') return
            onSessionListFailed?.(hubReadErrorMessage(failure.reason))
          } else {
            clearSessionLoadError()
          }
        }),
        dispatchAuthoritativeRefresh(retryable, observeFailure),
        withinHubSnapshotTimeout(getPushSettings).then((settings) => {
          if (settings && isCurrent()) {
            // Mutes may arrive after this refresh has applied replacement links.
            applyMutedSessions(settings.mutedSessions.map(followReplacements), startedAtMuteRevision)
          }
        }).catch((caught: unknown) => {
          observeFailure(caught)
          throw caught
        }),
      ])
      if (!isCurrent()) return
      const failed = preferredRefreshFailure(settled, retryable)
      if (!failed) {
        setRefreshState('fresh')
        endResume()
        return
      }
      setRefreshState('stale')
      if (retryable(failed.reason) && document.visibilityState === 'visible') {
        observeFailure(failed.reason)
        continueResume()
        return
      }
      // A refusal ends the automatic loop; it is not a successful refresh.
      endResume()
      setRefreshMessage(hubReadErrorMessage(failed.reason))
      throw failed.reason
    }
    authoritativeRefreshRef.current = refreshAllAuthoritativeState

    const clearSocketRetry = () => {
      if (retry !== undefined) window.clearTimeout(retry)
      retry = undefined
    }
    const releaseSocket = (current: WebSocket) => {
      if (socket !== current) return false
      socket = undefined
      watchdog?.stop()
      watchdog = undefined
      if (eventSocketRef.current === current) {
        eventSocketRef.current = undefined
        eventSocketPatchesRef.current = undefined
      }
      setEventSocketOpen(false)
      return true
    }
    // The event socket's notice: when the socket was lost, and the cause its probe found.
    // On the monotonic clock, so a device clock stepping back can't hold it off.
    let lostAt: number | undefined
    let lostCause: ConnectionCause | undefined
    let noticeTimer: number | undefined
    let probing = false
    let openings = 0
    // Probes in a row that found the hub answering while the socket still failed.
    let answeringProbes = 0
    const showNotice = () => {
      window.clearTimeout(noticeTimer)
      noticeTimer = undefined
      const remaining = lostAt === undefined || !lostCause ? 0 : lostAt + connectionNoticeDelay(lostCause) - performance.now()
      setConnectionNotice(remaining <= 0 && lostAt !== undefined ? lostCause : undefined)
      if (remaining > 0) noticeTimer = window.setTimeout(showNotice, remaining)
    }
    const socketFound = () => {
      if (lostAt === undefined) return
      lostAt = lostCause = undefined
      answeringProbes = 0
      setHubSocketLost(false)
      setError(withoutNoAnswer)
      showNotice()
    }
    // A WebSocket that fails never says why; an HTTP request to the hub does.
    // Even when the browser says it is offline: the flag can be wrong, and an
    // expired sign-in reaches its own notice only through a request.
    const probeLostSocket = () => {
      if (probing) return
      probing = true
      const opening = openings
      void probeHubConnection().then((answer) => {
        probing = false
        if (stopped || opening !== openings || lostAt === undefined) return
        answeringProbes = answer === 'answered' ? answeringProbes + 1 : 0
        // Once could be a restart finishing between the socket and the probe.
        lostCause = answer !== 'answered' ? answer : answeringProbes >= 2 ? { kind: 'live-updates' } : undefined
        // An expired sign-in notes itself; a single answering probe may be a restart finishing.
        const noted = answer === undefined ? 'other' : lostCause?.kind
        if (noted && visible() && !hubSignInExpired()) noteConnectionDrop(noted)
        showNotice()
      })
    }
    // Starts the grace again: a page coming back or a network returning is not yet a failure.
    const restartNoticeClock = () => {
      if (lostAt === undefined) return
      lostAt = performance.now()
      if (lostCause?.kind === 'offline') lostCause = undefined
      showNotice()
    }
    const onSocketClosed = (current: WebSocket) => {
      if (!releaseSocket(current) || stopped) return
      lostAt ??= performance.now()
      setHubSocketLost(true)
      probeLostSocket()
      const delay = hubEventReconnectDelay(reconnectDelay)
      reconnectDelay = Math.min(reconnectDelay * 2, HUB_EVENT_MAX_RECONNECT_MS)
      retry = window.setTimeout(() => {
        retry = undefined
        connect()
      }, delay)
    }
    const connect = () => {
      if (stopped || socket || retry !== undefined) return
      // The gateway would turn every attempt away until the sign-in is renewed.
      if (hubSignInExpired()) {
        paused = true
        return
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      // Asks to be sent what changed in a session rather than all of it. Its
      // patches only apply to what this socket was itself sent, so every new
      // socket starts from whole sessions; an older hub ignores the request.
      // A window, too: each session arrives as its latest messages, so a long
      // one is never sent whole to a page that may not even show it. Task
      // lists arrive as summaries, then as the tasks that changed.
      const current = new WebSocket(
        `${protocol}//${window.location.host}/api/events?patches=1&window=${TRANSCRIPT_WINDOW}&tasks=changes&keepalive=1`,
      )
      socket = current
      eventSocketRef.current = current
      let opened = false
      let keepaliveConfirmed = false
      // Older hubs ignore keepalive=1. Bound their opening handshake, but
      // do not treat silence after opening as a failure without confirmation.
      const liveness = watchHubEventSocket(() => {
        onSocketClosed(current)
        // A half-open socket may never complete the close handshake.
        current.close(4000, 'Event stream silent')
      }, visible, () => !opened || keepaliveConfirmed)
      watchdog = liveness
      liveness.activity()
      const patches = new SessionPatchReceiver((request) => {
        if (current.readyState === WebSocket.OPEN) current.send(JSON.stringify(request))
      })
      eventSocketPatchesRef.current = patches
      current.onopen = () => {
        if (socket !== current) return
        opened = true
        openings += 1
        sendConnectionDrop()
        socketFound()
        liveness.activity()
        setEventSocketOpen(true)
        publishFeatureEvent({ type: 'hub.connected' })
        reportOraclePresenceRef.current()
        reconnectDelay = 1_000
        sessionKnowledgeRootRef.current.refresh()
        // Order events are not replayed, so a reorder committed while this
        // socket was down would otherwise stay invisible until the next one.
        void syncSessionOrderRef.current()
        // Nor are category events.
        void syncSessionCategoriesRef.current()
        // Settings events are not replayed either.
        void settingsClient.sync()
        setScheduleProposalEpoch((current) => current + 1)
        void refreshAllAuthoritativeState(setSessionLoadError).catch(() => undefined)
      }
      current.onmessage = (message) => {
        if (socket !== current) return
        const keepalive = message.data === HUB_EVENT_KEEPALIVE
        keepaliveConfirmed ||= keepalive
        liveness.activity()
        socketFound()
        if (keepalive) return
        const wireEvent = JSON.parse(message.data as string) as HubWireEvent
        if (wireEvent.type === 'computer.updated' && isRetiredPairing(wireEvent.computer.id, wireEvent.computer.lifecycleGeneration)) return
        if (wireEvent.type === 'computer.removed') {
          const { computerId, lifecycleGeneration } = wireEvent
          if (isRetiredPairing(computerId, lifecycleGeneration)) return
          const current = computersRef.current.find(({ id }) => id === computerId)
          rememberRetiredPairing(computerId, lifecycleGeneration ?? current?.lifecycleGeneration)
          // A snapshot or reply can install the new owner before this event lands.
          // Don't invalidate that pairing's drafts or socket patch bases.
          if (lifecycleGeneration !== undefined && current?.lifecycleGeneration !== undefined &&
            current.lifecycleGeneration !== lifecycleGeneration) return
        }
        if ('lifecycleGeneration' in wireEvent && wireEvent.type !== 'computer.removed' &&
          wireEvent.lifecycleGeneration !== undefined) {
          const computerId = 'session' in wireEvent ? wireEvent.session.computerId : wireEvent.computerId
          if (computerId === undefined) return
          const current = computersRef.current.find(({ id }) => id === computerId)
          // A frame serialized before Replace can arrive after its HTTP reply.
          // Reject it before it can populate or invalidate the new patch base.
          if ((current?.lifecycleGeneration !== undefined && current.lifecycleGeneration !== wireEvent.lifecycleGeneration) ||
            (!current && forgottenComputers.current.has(computerId)) ||
            isRetiredPairing(computerId, wireEvent.lifecycleGeneration)) return
        }
        const event = patches.receive(wireEvent)
        if (!event) return
        publishFeatureEvent(event)
        if (isManagerEvent(event)) {
          // The manager's conversation, not session lifecycle: it must not
          // move the transcript sequence either.
          for (const listener of managerListenersRef.current) listener(event)
          raiseOracleShellNotificationRef.current(event)
        } else if (event.type === 'schedule-proposals.changed' || event.type === 'schedules.changed') {
          setScheduleProposalEpoch((current) => current + 1)
        } else if (event.type === 'schedule.run.notification') {
          raiseScheduleShellNotificationRef.current(event.notification)
        } else if (event.type === 'session.knowledge.updated') {
          sessionKnowledgeRootRef.current.applyUpdate(event.binding)
        } else if (event.type === 'session.order.updated') {
          // Preference state, not session lifecycle: it must not advance the
          // transcript sequence the snapshot reconciliation depends on.
          applySessionOrderSnapshot(event.order)
        } else if (event.type === 'session.categories.updated') {
          // Preference state as well, which moves no transcript sequence.
          applySessionCategoriesRef.current(event.categories)
        } else if (event.type === 'settings.updated') {
          settingsClient.receive(event.settings)
        } else if (event.type === 'session.upserted') {
          setResourcesView((view) => view?.ownerKey === sessionKey(event.session) &&
            view.signature !== sessionResourceOwner(event.session) ? undefined : view)
          eventSequenceRef.current = nextSessionEventSequence()
          sessionEventSequenceRef.current.set(
            sessionKey(event.session),
            eventSequenceRef.current,
          )
          pendingReplacements.current.delete(sessionKey(event.session))
          // A closed session reopened, here or on another device.
          if (closedSessionKeys.current.delete(sessionKey(event.session))) {
            removedSessions.current.delete(sessionKey(event.session))
          }
          recentlyClosedRef.current.forget(sessionKey(event.session))
          // Written straight through as well as scheduled. The ref is assigned
          // during render, so a request that finishes before React commits
          // would reconcile against a list this event is not in yet and drop
          // the replacement it is announcing.
          // A node resync's roster summary never read the transcript; the one
          // already shown stays rather than being blanked.
          const arrived = (current: ManagedSession[]) => event.summary
            ? carrySnapshotTranscripts([event.session], current)[0]
            : event.session
          sessionsRef.current = upsertSession(
            sessionsRef.current,
            arrived(sessionsRef.current),
          )
          setSessions((current) => upsertSession(current, arrived(current)))
          // The arrival is the newest word on its own ancestry, and the loads
          // only ever see what the server last listed. Without this, state
          // under an ancestor waits for a reload that may never come.
          claimReplacedSessions([event.session])
        } else if (event.type === 'session.removed') {
          sessionKnowledgeRootRef.current.forgetSession(event.computerId, event.sessionId)
          setResourcesView((view) => view?.ownerKey === `${event.computerId}:${event.sessionId}` ? undefined : view)
          const removedKey = `${event.computerId}:${event.sessionId}`
          // Answers were about the conversation that is gone, and a cleared
          // session's replacement starts without it.
          setSideQuestions(withoutSideQuestions((key) => key === removedKey))
          // Said outright, so a later answer that simply does not mention it
          // is not what settles it, and a delayed clear response must not put
          // it back.
          removedSessions.current.add(removedKey)
          claimTombstone(removedKey)
          if (event.closed) {
            closedSessionKeys.current.add(removedKey)
            void recentlyClosedRef.current.refresh()
          } else {
            closedSessionKeys.current.delete(removedKey)
            recentlyClosedRef.current.forget(removedKey)
          }
          // Whatever this session was itself promised as, it is not on its way
          // any more. Left pending, selection cleanup went on preserving a
          // session that had been deleted and the reader sat on a blank
          // conversation, with the overlapping snapshot unable to settle it
          // because this very removal moved its watermark on.
          pendingReplacements.current.delete(removedKey)
          settleAttachmentTargetWaiters(removedKey, undefined)
          eventSequenceRef.current = nextSessionEventSequence()
          sessionEventSequenceRef.current.set(
            removedKey,
            eventSequenceRef.current,
          )
          // Removal reaches every client. A cleared session was replaced
          // rather than deleted, so everything it was carrying moves across on
          // all of them instead of being discarded on any of them.
          if (event.replacedBy) {
            const replacementKey = `${event.computerId}:${event.replacedBy}`
            const movedAttachmentIds = new Set(
              (composerAttachmentsRef.current[removedKey] || []).map(
                (attachment) => attachment.id,
              ),
            )
            migrateSessionStateRef.current(removedKey, replacementKey)
            if (movedAttachmentIds.size > 0) {
              const pending =
                pendingAttachmentReplacements.current.get(replacementKey) ||
                new Set<string>()
              for (const id of movedAttachmentIds) {
                pending.add(id)
              }
              pendingAttachmentReplacements.current.set(replacementKey, pending)
            }
            // Removal and upsert are separate events. Following the
            // replacement now stops the fallback from selecting an unrelated
            // session in the gap, which the later upsert would not undo.
            pendingReplacements.current.add(replacementKey)
            replacedInto.current.set(removedKey, replacementKey)
            // Seen live, so the snapshot's lineage has nothing left to claim.
            adoptedReplacements.current.add(removedKey)
            // The replacement changed here too, so a snapshot taken before
            // this event cannot speak for it either.
            sessionEventSequenceRef.current.set(
              replacementKey,
              eventSequenceRef.current,
            )
            setSelectedKey((current) =>
              current === removedKey ? replacementKey : current,
            )
          } else if (!clearingSessions.current.has(removedKey)) {
            // A clear issued here has not returned its replacement yet. A node
            // on an older build sends no link, so everything this session
            // carries is held until the response names the replacement.
            submissionAnchors.current.delete(removedKey)
            updateComposerDrafts([removedKey], (current) => {
              const { [removedKey]: _removed, ...remaining } = current
              return remaining
            })
            forgetKnowledgeSessionRef.current(removedKey)
            forgetAttachments(removedKey)
          }
          setSessions((current) =>
            current.filter(
              (session) =>
                session.id !== event.sessionId ||
                session.computerId !== event.computerId,
            ),
          )
          setBackgroundTaskSnapshots((current) => {
          const { [removedKey]: _removed, ...remaining } = current
          return remaining
          })
          // The session is gone, so nothing here can ever be settled against
          // it again. Left behind, the text of a prompt that failed stayed in
          // this browser's storage for good.
          forgetRestoredDraft(removedKey)
          // Another window may have stored it after this one loaded.
          declinedFailures.current.delete(removedKey)
          storeDeclinedFailure(removedKey)
          handledFailures.current.delete(removedKey)
          unshownFailures.current.delete(removedKey)
          acceptedSubmissionTokens.current.delete(removedKey)
        } else if (event.type === 'session.tasks.updated') {
          const key = `${event.computerId}:${event.sessionId}`
          eventSequenceRef.current = nextSessionEventSequence()
          backgroundTaskEventSequenceRef.current.set(
          key,
          eventSequenceRef.current,
          )
          setBackgroundTaskSnapshots((current) => ({
          ...current,
          [key]: {
            tasks: event.tasks,
            runningCount: event.runningCount,
            supported: event.supported,
            hasRunningBackgroundAgent: event.hasRunningBackgroundAgent,
            ...(event.summary ? { summary: true as const } : {}),
          },
          }))
        } else if (event.type === 'computer.updated') {
          if (pairingChanged(event.computer)) computerRemoved(event.computer.id)
          setResourcesView((view) => view?.computerId === event.computer.id &&
            view.registrationId !== event.computer.registrationId ? undefined : view)
          // The hub filters retired clients before publishing this event.
          // A new pairing may be announced by another tab without a refresh.
          forgottenComputers.current.delete(event.computer.id)
          liftUnpairedTombstones(event.computer.id)
          eventSequenceRef.current = nextSessionEventSequence()
          // Only the computer record is newer, not its sessions. A paired node
          // going offline is an ordinary update, and treating it as reason to
          // reject the snapshot discards every session that computer has.
          computerRecordSequenceRef.current.set(
            event.computer.id,
            eventSequenceRef.current,
          )
          computersRef.current = upsertComputer(computersRef.current, event.computer)
          setComputers(computersRef.current)
        } else if (event.type === 'computer.removed') {
          computerRemoved(event.computerId)
        } else if (event.type === 'error') {
          // A prompt that was handed over and then failed to send is gone from
          // the queue and was never in the composer, so the text comes back
          // here or nowhere. Anything typed since is newer and is left alone.
          if (event.type === 'error' && event.notify) {
            raiseAlertShellNotificationRef.current(event.computerId, event.message)
          }
          if (event.type === 'error' && event.failedPrompt && event.sessionId) {
            restoreFailedPromptRef.current(
              `${event.computerId || ''}:${event.sessionId}`,
              event.failedPrompt,
              event.failedPromptAt,
            )
          }
          setError(event.message)
        }
      }
      current.onclose = () => onSocketClosed(current)
    }
    const reconnectNow = () => {
      if (stopped) return
      const now = performance.now()
      // A wake can deliver both online and visibilitychange.
      if (socket && now - restartedAt < 250) {
        watchdog?.activity()
        return
      }
      restartedAt = now
      clearSocketRetry()
      reconnectDelay = 1_000
      if (socket) {
        const previous = socket
        releaseSocket(previous)
        previous.close()
      }
      connect()
    }

    const refreshAfterResume = () => {
      resumeRetry = undefined
      void refreshAllAuthoritativeState(setSessionLoadError).catch(() => undefined)
    }
    // Called by any refresh that could not reach the hub during a resume episode.
    function continueResume() {
      if (resumeSince === undefined || stopped || document.visibilityState !== 'visible') return
      if (resumeRetry !== undefined) return
      resumeRetry = window.setTimeout(refreshAfterResume, resumeDelay)
      resumeDelay = Math.min(resumeDelay * 2, 10_000)
    }
    const handleVisibility = () => {
      stopResumeRetry()
      const isVisible = visible()
      const returning = isVisible && !wasVisible
      wasVisible = isVisible
      if (returning) restartNoticeClock()
      if (returning) reconnectNow()
      else watchdog?.activity()
      if (isVisible) {
        resumeSince = Date.now()
        resumeRecoveringRef.current = true
        refreshAfterResume()
      } else {
        // Hidden pages do not retry, so failures meanwhile report as before.
        resumeSince = undefined
        resumeRecoveringRef.current = false
      }
    }
    // The browser reports its network back: retry now rather than after the backoff.
    const handleOnline = () => {
      restartNoticeClock()
      reconnectNow()
      if (resumeRetry === undefined) {
        // A list that failed while offline is retried now, as its Retry would.
        if (!sessionLoadFailedRef.current) return
        setLoading(true)
        clearSessionLoadError()
        setSessionLoadAttempt((current) => current + 1)
        return
      }
      window.clearTimeout(resumeRetry)
      refreshAfterResume()
    }
    // Renewed, perhaps in another tab: catch up on what was refused meanwhile.
    const handleSignIn = () => {
      if (stopped) return
      if (hubSignInExpired()) {
        if (visible()) noteConnectionDrop('sign-in')
        return
      }
      if (paused) {
        paused = false
        reconnectDelay = 1_000
        connect()
      } else {
        // Renewed while the socket stayed open: the loss ends here, not with the next outage.
        if (socket?.readyState === WebSocket.OPEN) sendConnectionDrop()
        void refreshAllAuthoritativeState(setSessionLoadError).catch(() => undefined)
      }
    }
    const unsubscribeSignIn = subscribeHubSignIn(handleSignIn)
    reconnectHubRef.current = () => {
      reconnectNow()
      void refreshAllAuthoritativeState(setSessionLoadError).catch(() => undefined)
    }

    connect()
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('online', handleOnline)
    return () => {
      stopped = true
      stopResumeRetry()
      window.clearTimeout(noticeTimer)
      reconnectHubRef.current = () => undefined
      resumeRecoveringRef.current = false
      window.removeEventListener('online', handleOnline)
      if (authoritativeRefreshRef.current === refreshAllAuthoritativeState) {
        authoritativeRefreshRef.current = async () => undefined
      }
      document.removeEventListener('visibilitychange', handleVisibility)
      unsubscribeSignIn()
      clearSocketRetry()
      if (socket) {
        const previous = socket
        releaseSocket(previous)
        previous.close()
      }
    }
  }, [loadBackgroundTasks, settingsClient, upsertSession])

  const latestContent = selected?.messages.at(-1)?.content
  /** Puts the timeline's end in view and remembers where that left it. */
  const pinTimeline = useCallback(() => {
    const timeline = timelineRef.current
    if (!timeline) {
      return
    }
    scrollToEnd(timeline, pinnedScrollTopRef.current)
    pinnedScrollTopRef.current = timelineEndRef.current = timeline.scrollTop
    timelineWatch.current?.endInView()
  }, [])
  const pinTimelineIfFollowing = useCallback(() => {
    if (!autoScrollRef.current) return
    const timeline = timelineRef.current
    const pinnedAt = pinnedScrollTopRef.current
    // A view above where it was pinned, and away from the end, may be the
    // reader's scroll, whose event hasn't arrived yet.
    if (
      timeline &&
      pinnedAt !== undefined &&
      timeline.scrollTop < pinnedAt - 1 &&
      timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight > timelineBottomThreshold
    ) {
      timelineScrolled()
      if (!autoScrollRef.current) return
    }
    // Still near the end, but on their way up: not pulled back.
    if (timelineWatch.current?.waitsForReader()) return
    pinTimeline()
  }, [pinTimeline])
  // Whatever changes the size of the timeline or of what is in it -- the
  // window, a panel beside it, a diagram drawn late -- a reader who is
  // following stays at the end. A scroll they made this frame has been read.
  const attachTimeline = useCallback((timeline: HTMLDivElement | null) => {
    timelineRef.current = timeline
    timelineWatch.current?.stop()
    timelineWatch.current = timeline
      ? watchScrollBox(timeline, () => {
          if (timelineWatch.current?.readerScrollingUp()) pinTimelineIfFollowing()
          else if (autoScrollRef.current) pinTimeline()
        })
      : undefined
  }, [pinTimeline, pinTimelineIfFollowing])
  useEffect(() => {
    if (autoScrollSessionRef.current !== selectedKey) {
      autoScrollSessionRef.current = selectedKey
      setFollowsLatest(true)
      timelineWatch.current?.startOver()
    }
    const known = requiredActionRef.current
    if (pendingActionId === undefined) {
      requiredActionRef.current = undefined
    } else if (
      !known ||
      known.sessionKey !== selectedKey ||
      known.actionId !== pendingActionId
    ) {
      requiredActionRef.current = {
        sessionKey: selectedKey,
        actionId: pendingActionId,
        shown: false,
      }
    }
    const requiredAction = requiredActionRef.current
    const revealDue = requiredAction !== undefined && !requiredAction.shown
    if (!autoScrollRef.current && !revealDue) {
      return
    }
    const frame = window.requestAnimationFrame(() => {
      // Decided when the frame runs (#1089): a reader who left the end since
      // it was asked for stays where they went, except that a question or
      // permission not yet shown still comes into view, leaving them paused.
      const revealOnly = !autoScrollRef.current
      if (revealOnly && !revealDue) return
      if (!revealDue && timelineWatch.current?.waitsForReader()) return
      if (requiredAction) requiredAction.shown = true
      bottomRef.current?.scrollIntoView({ block: 'end' })
      if (revealOnly) {
        // The scroll event comes later; nothing smooth-scrolls the timeline,
        // so this is already where the reveal left it.
        revealedScrollTopRef.current = timelineRef.current?.scrollTop
      } else {
        pinTimeline()
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [
    selectedKey,
    selected?.messages.length,
    latestContent,
    pendingActionId,
    pinTimeline,
  ])

  // Whatever changes the open session -- the agent's activity, a card, the
  // queue or fork status under the conversation -- or a sent message waiting
  // in its terminal keeps a reader who is following at the end. Done before the browser
  // paints, so the new end never shows below the fold first.
  useLayoutEffect(() => {
    pinTimelineIfFollowing()
  }, [pinTimelineIfFollowing, selected, selectedPendingEchoes, forkingSessions, forkOutcomes, selectedComputerOnline, selectedForkBlocked, uiV2])
  // The bar shortens the transcript. A reader following it stays at its end.
  useLayoutEffect(() => {
    pinTimelineIfFollowing()
  }, [bottomNoticeHeight, pinTimelineIfFollowing])

  function timelineScrolled() {
    const timeline = timelineRef.current
    if (!timeline) {
      return
    }
    // Still where a reveal put the view: its own scroll, and the reader who
    // was not following still isn't. Anywhere else is the reader's doing.
    // Lower than that AND at the very end is only the browser clamping it
    // after the content shrank: a reader going up leaves the end, and one
    // going down ends past revealedAt.
    const revealedAt = revealedScrollTopRef.current
    if (revealedAt !== undefined) {
      const clamped = timeline.scrollTop < revealedAt &&
        timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight < 1
      if (Math.abs(timeline.scrollTop - revealedAt) < 1 || clamped) {
        if (clamped) revealedScrollTopRef.current = timeline.scrollTop
        setFollowsLatest(false)
        return
      }
      revealedScrollTopRef.current = undefined
    }
    // Still where the view last put the end: the content grew or moved under
    // the reader, who did not go anywhere.
    const pinnedAt = pinnedScrollTopRef.current
    if (pinnedAt !== undefined && Math.abs(timeline.scrollTop - pinnedAt) < 1) {
      if (autoScrollRef.current) {
        pinTimeline()
      }
      return
    }
    // The browser moved the view as it laid the conversation out again.
    if (autoScrollRef.current && pinnedAt !== undefined && timelineWatch.current?.movedByLayout(pinnedAt)) {
      if (!timelineWatch.current.holdsOpened()) pinTimeline()
      return
    }
    const distanceFromBottom =
      timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight
    // As they scroll, up or a little back, only the reader's own way counts, from
    // where the end was: what came below it meanwhile waits (`waitsForReader`).
    const nearby = autoScrollRef.current && pinnedAt !== undefined &&
      Boolean(timelineWatch.current?.readerScrolling()) &&
      timelineEndRef.current - timeline.scrollTop <= timelineBottomThreshold
    // Scrolling up stops the view following the conversation, and scrolling
    // back to the end takes it up again.
    const following = nearby || distanceFromBottom <= timelineBottomThreshold
    pinnedScrollTopRef.current = nearby ? pinnedAt : following ? timeline.scrollTop : undefined
    if (following && !nearby) {
      timelineEndRef.current = timeline.scrollTop + distanceFromBottom
      timelineWatch.current?.endInView()
    }
    setFollowsLatest(following)
  }

  function setFollowsLatest(following: boolean) {
    // Following again, on a session change, Scroll to latest, a send or a
    // return to the end, ends what a reveal left behind.
    if (following) revealedScrollTopRef.current = undefined
    autoScrollRef.current = following
    setFollowingLatest((current) =>
      current === following ? current : following,
    )
  }

  /** Returns to the end of the conversation and follows it again. */
  function followLatest() {
    timelineWatch.current?.startOver()
    setFollowsLatest(true)
    bottomRef.current?.scrollIntoView({ block: 'end' })
    pinTimeline()
  }

  useLayoutEffect(() => {
    const textarea = composerRef.current
    if (!textarea) {
      return
    }
    const mobile =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(max-width: 960px)').matches
        : window.innerWidth <= 960
    const maximumHeight = composerMaximumHeight(mobile, viewportHeight)
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(
      textarea.scrollHeight,
      maximumHeight,
    )}px`
    // The composer just took height from the transcript, which pushes the
    // newest message out of sight without the reader having gone anywhere.
    // Done here, before the browser paints, so the view does not jump.
    if (autoScrollRef.current) {
      pinTimeline()
    }
  }, [composerShown, sideQuestionDraft, viewportHeight])

  // Puts text in the composer as a thing of its own, with no paste metadata
  // carried over. Reconciling would keep a tracked label that happens to match
  // one in the new text, so a queued message holding a literal label was sent
  // with somebody else's pasted payload hidden behind it.
  function replaceComposer(value: string) {
    if (!selectedKey) {
      return
    }
    const targetKey = followReplacementsRef.current(selectedKey)
    updateComposerDrafts([targetKey], (current) =>
      writeComposerContent(current, targetKey, { text: value, pastes: [] }),
    )
  }

  function setComposer(value: string) {
    if (!selectedKey) {
      return
    }
    const targetKey = followReplacementsRef.current(selectedKey)
    let cursor: number | undefined
    updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey] || { text: '', pastes: [] }
      const edited = reconcileComposerEdit(existing, value)
      if (edited.content.text !== value) {
        cursor = edited.cursor
      }
      return writeComposerEdit(current, targetKey, edited)
    })
    if (cursor !== undefined) {
      focusComposer(targetKey, cursor)
    }
  }

  function rememberComposerEdit(
    textarea: HTMLTextAreaElement,
    inputType: string,
  ) {
    if (!selectedKey) {
      return
    }
    const targetKey = followReplacementsRef.current(selectedKey)
    composerEditRef.current = {
      key: targetKey,
      before: textarea.value,
      start: textarea.selectionStart ?? textarea.value.length,
      end: textarea.selectionEnd ?? textarea.selectionStart ?? textarea.value.length,
      inputType,
    }
  }

  function composerBeforeInput(event: FormEvent<HTMLTextAreaElement>) {
    rememberComposerEdit(
      event.currentTarget,
      (event.nativeEvent as InputEvent).inputType || '',
    )
  }

  function composerCut(event: ReactClipboardEvent<HTMLTextAreaElement>) {
    composerEditRef.current = undefined
    const textarea = event.currentTarget
    if (event.defaultPrevented ||
        textarea.selectionStart === textarea.selectionEnd) {
      return
    }
    rememberComposerEdit(textarea, 'deleteByCut')
    const captured = composerEditRef.current
    const native = event.nativeEvent
    queueMicrotask(() => {
      if (native.defaultPrevented && composerEditRef.current === captured) {
        composerEditRef.current = undefined
      }
    })
  }

  function composerChanged(value: string, inputType?: string) {
    if (!selectedKey) {
      return
    }
    const targetKey = followReplacementsRef.current(selectedKey)
    const edit = composerEditRef.current
    composerEditRef.current = undefined
    let cursor: number | undefined
    updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey] || { text: '', pastes: [] }
      if (!value) {
        return writeComposerContent(current, targetKey, { text: '', pastes: [] })
      }
      let edited: ComposerEdit | undefined
      if (
        edit?.key === targetKey &&
        edit.before === composerInputValue(existing.text) &&
        (edit.inputType !== 'deleteByCut' || inputType === 'deleteByCut')
      ) {
        let start = edit.start
        let end = edit.end
        const removed = edit.before.length - value.length
        if (start === end && removed > 0) {
          if (edit.inputType.endsWith('Backward')) {
            start = Math.max(0, start - removed)
          } else if (edit.inputType.endsWith('Forward')) {
            end = Math.min(edit.before.length, end + removed)
          }
        }
        const insertedLength =
          value.length - (edit.before.length - (end - start))
        if (
          insertedLength >= 0 &&
          (edit.inputType !== 'deleteByCut' || insertedLength === 0) &&
          edit.before.slice(0, start) === value.slice(0, start) &&
          edit.before.slice(end) === value.slice(start + insertedLength)
        ) {
          edited = applyComposerEdit(
            existing,
            composerTextPosition(existing.text, start),
            composerTextPosition(existing.text, end),
            { text: value.slice(start, start + insertedLength), pastes: [] },
          )
        }
      }
      edited ??= reconcileComposerEdit(existing, value)
      if (edited.content.text !== value) {
        cursor = edited.cursor
      }
      return writeComposerEdit(current, targetKey, edited)
    })
    reconcileComposerAttachmentRows(targetKey)
    if (cursor !== undefined) {
      focusComposer(targetKey, cursor)
    }
  }

  function failureStampFor(key: string): string | undefined {
    const current = sessionsRef.current.find((session) =>
      sessionKey(session) === followReplacementsRef.current(key),
    )
    return current?.failedPrompt?.failedAt || current?.failedPrompt?.content
  }

  function liveSessionFor(key: string): ManagedSession | undefined {
    return sessionsRef.current.find((session) => sessionKey(session) === followReplacementsRef.current(key))
  }

  function reofferFailedPrompt(key: string) {
    key = followReplacementsRef.current(key)
    const failed = sessionsRef.current.find((session) => sessionKey(session) === key)?.failedPrompt
    if (!failed?.content) {
      return
    }
    // The token stays. A reader who edits what they were handed and then
    // fails to send it still has that failure's text in front of them, and
    // dropping the token means no later submission can be recognised as the
    // answer to it, because the words no longer match.
    handledFailures.current.delete(key)
    restoreFailedPrompt(key, failed.content, failed.failedAt)
  }

  function restoreFailedPrompt(rawKey: string, content: string, failedAt?: string) {
    const key = followReplacementsRef.current(rawKey)
    if (removedSessions.current.has(key)) {
      return
    }
    const stamp = failedAt || content
    if (declinedFailures.current.get(key) === stamp) {
      unshownFailures.current.delete(key)
      return
    }
    // Hidden for a Send again that is out or still clearing: the next update
    // says whether it is back, so nothing is offered meanwhile, not even into
    // a box cleared since.
    if (recoveryClaimLive(key)) return
    if (handledFailures.current.get(key) === stamp || acceptedSubmissionTokens.current.get(key)?.has(stamp)) {
      return
    }
    // An empty editor while a submission is pending is not a free draft.
    // Only the response to that request can release its ownership.
    if (
      submissionInFlight(key) ||
      (composerDraftsRef.current[key]?.pendingSubmission &&
        !composerDraftsRef.current[key]?.pendingSubmission?.accepted) ||
      boxBusyWriting(key)
    ) {
      // Kept rather than dropped: if that submission then fails, nothing else
      // comes back to this, and the text would stay invisible while its
      // marker holds the queue.
      unshownFailures.current.set(key, { content, stamp })
      return
    }
    const existing = composerDraftsRef.current[key]
    const draft = existing ? durableComposerDraft(key, existing) : undefined
    if (restoredDraftStamps.current[key] === stamp) {
      // Provenance, rather than matching words, keeps an edited recovery
      // answering its failure without claiming unrelated newer writing.
      handledFailures.current.set(key, stamp)
      unshownFailures.current.delete(key)
      // A browser-only command can empty a recovery without answering it.
      if (!draft?.text) {
        updateComposerDrafts([key], (current) =>
          writeComposerContent(current, key, { text: content, pastes: [] }),
        )
      }
      return
    }
    if (draft?.text) {
      // Merely observing a failure must not turn a history preview into the
      // user's draft by invalidating the unsent text behind it.
      unshownFailures.current.set(key, { content, stamp })
      return
    }
    handledFailures.current.set(key, stamp)
    unshownFailures.current.delete(key)
    rememberRestoredDraft(key, stamp, content)
    updateComposerDrafts([key], (current) =>
      writeComposerContent(current, key, { text: content, pastes: [] }),
    )
  }

  function removeUntouchedRecovery(key: string, handed: string) {
    const existing = composerDraftsRef.current[key]
    if (!existing) {
      return
    }
    const draft = durableComposerDraft(key, existing)
    // A missing failure marker does not acknowledge an HTTP submission.
    // Neither its restored text nor writing begun while it was in flight is
    // owned by the old failure, even when the words happen to be identical.
    if (
      (draft.pendingSubmission && !draft.pendingSubmission.accepted) ||
      draft.deliveryUncertain ||
      draft.text !== handed ||
      // The same words in a rewrite are that queued message, and under live
      // dictation they are what the spoken words join. The copy stays,
      // without its token, as an edited one does.
      boxBusyWriting(key)
    ) {
      return
    }
    // Cleared where it is: behind a history preview that is really open, in
    // the parked draft, so the preview stays; otherwise in the box.
    const history = composerHistoryRef.current[key]
    if (!history || history.index >= history.messages.length) {
      updateComposerDrafts([key], (current) =>
        writeComposerContent(current, key, { text: '', pastes: [] }),
      )
      return
    }
    composerHistoryRef.current[key] = { ...history, draft: '', draftPastes: [] }
    updateComposerDrafts([], (current) => current[key] ? { ...current } : current)
  }

  // A queued message being rewritten, or dictation listening or finishing,
  // whose words are on screen but not yet stored. A failed message the hub
  // reports is neither put into this box nor taken out of it until that is
  // over. Connecting shows nothing yet and may never start, so it does not count.
  function boxBusyWriting(rawKey: string): boolean {
    const key = followReplacementsRef.current(rawKey)
    const dictating = dictationTargetRef.current
    return Boolean(composerDraftsRef.current[key]?.queuedEdit) ||
      (dictating !== undefined &&
        (dictationStatusRef.current === 'listening' || dictationStatusRef.current === 'finishing') &&
        followReplacementsRef.current(dictating) === key)
  }

  function recoveryClaimLive(key: string): boolean {
    return sessionsRef.current.some((session) =>
      session.recoveryAcknowledgementPending && sessionKey(session) === key)
  }

  function submissionInFlight(key: string): boolean {
    return [...submissionsInFlight.current].some((submittedKey) =>
      followReplacementsRef.current(submittedKey) === key,
    )
  }

  // #1052: during a hold, a session's own draft (the one parked behind an
  // open history preview) that is empty, with nothing writing into it,
  // carries no failure token, however it was emptied, so the next words are
  // a new message, not the failure's copy. handledFailures stays, so the
  // copy is not put back. It runs before the sync effect below, so a copy
  // cleared under an earlier name is declined before that effect offers it.
  useEffect(() => {
    for (const session of sessions) {
      if (!queueHold(session)) continue
      const key = sessionKey(session)
      if (!(key in restoredDraftStamps.current)) continue
      const draft = composerDraftsRef.current[key]
      if (draft?.queuedEdit || boxBusyWriting(key)) continue
      // A Send on its way empties the box; its answer decides about the token.
      if (submissionInFlight(key) || draft?.pendingSubmission) continue
      const history = composerHistoryRef.current[key]
      const text = history && history.index < history.messages.length ? history.draft : draft?.text ?? ''
      if (text) continue
      const token = restoredDraftStamps.current[key]
      forgetRestoredDraft(key)
      // Only the failure this copy answers is declined: one that arrived
      // meanwhile has not been seen, and the sync effect offers it.
      if (!answersFailure(token, session.failedPrompt)) continue
      const declined = session.failedPrompt?.failedAt || session.failedPrompt?.content
      if (declined && declinedFailures.current.get(key) !== declined) {
        declinedFailures.current.set(key, declined)
        storeDeclinedFailure(key, declined)
      }
    }
  }, [sessions, sending, composerDrafts, dictationTarget, dictationStatus])

  // A browser that was not listening when the send failed learns about it from
  // the session itself. The event covers the connected case; this covers the
  // reconnect, and doing both means neither has to be relied on alone.
  useEffect(() => {
    for (const session of sessions) {
      const key = sessionKey(session)
      const failed = session.failedPrompt
      const stamped = failed?.failedAt || failed?.content || ''
      if (submissionInFlight(key)) {
        if (failed?.content) unshownFailures.current.set(key, { content: failed.content, stamp: stamped })
        continue
      }
      // Hidden while a Send again from somewhere is out or still clearing: it
      // may come back under a new token, so nothing here restores, clears or
      // unbinds until the hub says which.
      if (session.recoveryAcknowledgementPending) continue
      if (acceptedSubmissionTokens.current.get(key)?.has(stamped)) continue
      const protectedDraft = Boolean(
        composerDrafts[key] &&
        failedSubmissionBindings.current[key] === restoredDraftStamps.current[key] &&
        failedSubmissionBindings.current[key] !== undefined,
      )
      if (failed?.content) {
        // A different failure from the one this client is holding. The one it
        // was handed has been answered by somebody, and leaving that text on
        // screen has an offline tab resending it when it comes back.
        const held = restoredDraftStamps.current[key]
        const stamp = failed.failedAt || failed.content
        // A copy of the same message under a name it had before (#1052)
        // keeps that name while the box has text: the hub answers it with
        // the current one.
        const draft = composerDrafts[key]
        const answering = answersFailure(held, failed) && Boolean(draft && durableComposerDraft(key, draft).text)
        if (held !== undefined && held !== stamp && !protectedDraft && !answering) {
          const handed = restoredDraftContents.current[key]
          if (handed !== undefined) {
            removeUntouchedRecovery(key, handed)
          }
          forgetRestoredDraft(key)
          handledFailures.current.delete(key)
        }
        restoreFailedPromptRef.current(key, failed.content, failed.failedAt)
        // Said again every time the text comes back. A reload, a reconnect or
        // switching away and back leaves an ordinary-looking draft, and
        // sending it puts a second copy beside whatever is already in the
        // terminal's prompt.
        // Only for the conversation the reader is looking at. Said for one
        // they are not, it was consumed on their behalf: selecting that
        // session cleared the banner, and this would not say it again.
        const reading = Boolean(selectedRef.current && sessionKey(selectedRef.current) === key)
        if (failed.uncertain && reading && queueHold(session)) {
          // The hold says it instead (#1052): its line, or, while the keyboard
          // hides that, the box's note. Not again here each time it opens.
          setError((current) => current === uncertainDeliveryWarning ? undefined : current)
        } else if (failed.uncertain && reading && warnedUncertain.current.get(key) !== stamped) {
          warnedUncertain.current.set(key, stamped)
          setError(uncertainDeliveryWarning)
        }
        continue
      }
      acceptedSubmissionTokens.current.delete(key)
      // A failed request's draft must keep its token even if a newer snapshot
      // no longer offers it. Otherwise the next retry becomes an anonymous send.
      if (protectedDraft) continue
      // Gone, so somebody has answered for it -- another tab, another device,
      // or this one. What was remembered about it here goes with it, or a
      // submission from this client would carry a token for a failure that no
      // longer exists and let go of whichever one has taken its place.
      // The draft this client was handed goes too, but only while it is still
      // the text that was handed over. Left on screen it reads as something
      // waiting to be sent, and sending it delivers the prompt a second time.
      // Anything the reader has written since is theirs and stays.
      const handed = restoredDraftContents.current[key]
      if (handed !== undefined) {
        removeUntouchedRecovery(key, handed)
      }
      handledFailures.current.delete(key)
      unshownFailures.current.delete(key)
      if (declinedFailures.current.delete(key)) storeDeclinedFailure(key)
      forgetRestoredDraft(key)
    }
  }, [sessions, sending, composerDrafts])

  // A failure that had to wait is offered again as soon as the composer it
  // was meant for is free. Without this it stayed invisible while its marker
  // went on holding the queue.
  useEffect(() => {
    for (const [key, pending] of unshownFailures.current) {
      if (boxBusyWriting(key) || recoveryClaimLive(key)) continue
      const draft = composerDrafts[key]
      if (draft && (
        (draft.pendingSubmission && !draft.pendingSubmission.accepted) ||
        durableComposerDraft(key, draft).text
      )) {
        continue
      }
      handledFailures.current.delete(key)
      restoreFailedPromptRef.current(key, pending.content, pending.stamp)
    }
  }, [composerDrafts, dictationTarget, dictationStatus])

  function rememberRestoredDraft(key: string, stamp: string, content: string, submitted = false) {
    restoredDraftStamps.current = {
      ...restoredDraftStamps.current,
      [key]: stamp,
    }
    restoredDraftContents.current = {
      ...restoredDraftContents.current,
      [key]: content,
    }
    if (submitted) {
      failedSubmissionBindings.current = {
        ...failedSubmissionBindings.current,
        [key]: stamp,
      }
      writeStored(
        'agentic-remote:composer-submission-failures',
        JSON.stringify(failedSubmissionBindings.current),
      )
    }
    persistComposerRecoveryIdentity()
  }

  function forgetRestoredDraft(key: string) {
    if (!(key in restoredDraftStamps.current) && !(key in failedSubmissionBindings.current)) {
      return
    }
    const { [key]: _stamp, ...remainingStamps } = restoredDraftStamps.current
    const { [key]: _content, ...remainingContents } =
      restoredDraftContents.current
    restoredDraftStamps.current = remainingStamps
    restoredDraftContents.current = remainingContents
    const { [key]: _submission, ...remainingSubmissions } =
      failedSubmissionBindings.current
    failedSubmissionBindings.current = remainingSubmissions
    writeStored(
      'agentic-remote:composer-submission-failures',
      JSON.stringify(remainingSubmissions),
    )
    persistComposerRecoveryIdentity()
  }

  function persistComposerRecoveryIdentity() {
    // A failed identity write must not turn accepted delivery into a send
    // failure. Keep its in-memory ownership and retry with the next draft save.
    composerRecoveryStorageDirty.current = true
    const persisted = persistComposerDrafts(composerDraftsRef.current)
    if (persisted.ok) {
      setComposerStorageError(undefined)
    } else {
      reportComposerStorageFailure(persisted.error)
    }
  }

  /** Carries a recovery's identity to the session that replaced it. */
  function moveRestoredDraft(fromKey: string, toKey: string) {
    const stamp = restoredDraftStamps.current[fromKey]
    if (stamp !== undefined) {
      const content = restoredDraftContents.current[fromKey]
      const submitted = failedSubmissionBindings.current[fromKey] === stamp
      forgetRestoredDraft(fromKey)
      if (restoredDraftStamps.current[toKey] === undefined) {
        rememberRestoredDraft(toKey, stamp, content ?? '', submitted)
      }
    }
    const handled = handledFailures.current.get(fromKey)
    const unshown = unshownFailures.current.get(fromKey)
    // A decline answers the old session's line; the new one has none yet,
    // and offers the copy, so the decline's handled stamp stays behind too.
    const declined = declinedFailures.current.delete(fromKey)
    if (declined) storeDeclinedFailure(fromKey)
    handledFailures.current.delete(fromKey)
    unshownFailures.current.delete(fromKey)
    if (handled !== undefined && !declined && !handledFailures.current.has(toKey)) {
      handledFailures.current.set(toKey, handled)
    }
    if (unshown !== undefined && !unshownFailures.current.has(toKey)) {
      unshownFailures.current.set(toKey, unshown)
    }
  }

  function updateComposerDrafts(
    invalidateKeys: string[],
    update: (current: ComposerDrafts) => ComposerDrafts,
    requirePersistence = false,
    allowVolatileRecoveryAdmission = false,
    reports = true,
  ) {
    if (!composerMounted.current) {
      return false
    }
    const current = composerDraftsRef.current
    const next = update(current)
    if (next === current) {
      return false
    }
    const histories = invalidateKeys.map(
      (key) => [key, composerHistoryRef.current[key]] as const,
    )
    for (const key of invalidateKeys) {
      resetComposerHistory(key)
    }
    const persisted = persistComposerDrafts(next)
    if (!persisted.ok && requirePersistence && !allowVolatileRecoveryAdmission) {
      // Admission never owns the editor until every compatibility write has
      // succeeded. Undo any partial disk write without pretending that this
      // best-effort repair makes the rejected submission safe to dispatch.
      for (const [key, history] of histories) {
        if (history) {
          composerHistoryRef.current[key] = history
        }
      }
      const restored = persistComposerDrafts(current)
      if (reports) reportComposerStorageFailure(persisted.error, true, restored.ok)
      return false
    }
    // Editing remains in memory even when storage is unavailable. Commit the
    // ref and React state together so a failed save cannot split their text.
    const committed = reconcileAcceptedComposerDrafts(
      next,
      composerAcceptanceReceipts.current,
      persisted.ok,
    )
    composerDraftsRef.current = committed
    setComposerDrafts(committed)
    if (persisted.ok) {
      setComposerStorageError(undefined)
    } else {
      reportComposerStorageFailure(persisted.error)
    }
    return persisted.ok || allowVolatileRecoveryAdmission
  }

  function setComposerForKey(
    rawTargetKey: string,
    value: string,
    fromHistory = false,
    replacementPastes?: CollapsedPaste[],
  ) {
    // The key was taken before whatever this is finishing awaited. A clear
    // during that wait leaves it naming a session that is gone, and writing
    // there puts the text somewhere nothing will look for it again.
    const targetKey = followReplacementsRef.current(rawTargetKey)
    if (!value && !fromHistory && !submissionInFlight(targetKey)) {
      forgetRestoredDraft(targetKey)
      handledFailures.current.delete(targetKey)
    }
    updateComposerDrafts(fromHistory ? [] : [targetKey], (current) => {
      const existing = current[targetKey] || { text: '', pastes: [] }
      return writeComposerContent(current, targetKey, {
        text: value,
        pastes: replacementPastes ?? (fromHistory ? existing.pastes : []),
      })
    })
  }

  function resetComposerHistory(targetKey: string) {
    delete composerHistoryRef.current[targetKey]
  }

  function navigateMessageHistory(
    direction: -1 | 1,
    force = false,
    messageId?: string,
  ): boolean {
    if (!selected || !selectedKey) {
      return false
    }
    const userTurns = selected.messages
      .filter((message) => message.role === 'user' && !message.appGenerated && message.content.trim() &&
        !parseSessionMessage(message.content))
    const messages = userTurns.map((message) => message.content)
    if (messages.length === 0) {
      return false
    }

    const existing = composerHistoryRef.current[selectedKey]
    if (!existing && (direction > 0 || (!force && composer.trim()))) {
      return false
    }
    const history =
      existing && existing.messages.join('\0') === messages.join('\0')
        ? existing
        : {
            messages,
            index: messages.length,
            draft: existing?.draft ?? composer,
            draftPastes:
              existing?.draftPastes ?? composerDrafts[selectedKey]?.pastes ?? [],
          }
    const nextIndex = messageId ? userTurns.findIndex((message) => message.id === messageId) : Math.min(
      Math.max(history.index + direction, 0),
      messages.length,
    )
    if (nextIndex < 0) return false
    history.index = nextIndex
    composerHistoryRef.current[selectedKey] = history
    const value =
      nextIndex === messages.length ? history.draft : messages[nextIndex] || ''
    setComposerForKey(
      selectedKey,
      value,
      true,
      nextIndex === messages.length ? history.draftPastes : [],
    )
    if (messageId) return true
    window.requestAnimationFrame(() => {
      if (
        selectedRef.current &&
        sessionKey(selectedRef.current) === selectedKey
      ) {
        const textarea = composerRef.current
        textarea?.focus()
        textarea?.setSelectionRange(value.length, value.length)
      }
    })
    return true
  }

  function restoreComposerSubmission(
    rawTargetKey: string,
    submission: ComposerSubmission,
    deliveryUncertain = true,
  ) {
    const targetKey = followReplacementsRef.current(rawTargetKey)
    updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey]
      if (existing?.pendingSubmission?.id !== submission.id) {
        return current
      }
      return {
        ...current,
        [targetKey]: recoverPendingComposerDraft(
          durableComposerDraft(targetKey, existing),
          deliveryUncertain,
        ),
      }
    })
  }

  function appendComposerForKey(
    rawTargetKey: string,
    value: string,
    // Text belongs to whoever is writing it, so it follows a clear. A path
    // does not: an upload lives in the storage of the session it went to, and
    // handing its name to the replacement names a file that session has no
    // copy of.
    followsLineage = true,
    // The draft is left as it was unless the text could also be saved, and whoever asks says so.
    mustSave = false,
  ): boolean {
    const targetKey = followsLineage
      ? followReplacementsRef.current(rawTargetKey)
      : rawTargetKey
    // A transcription or upload can finish after its session (or computer) is gone.
    if (removedSessions.current.has(targetKey)) return false
    return updateComposerDrafts([targetKey], (current) => {
      const existing = durableComposerDraft(
        targetKey,
        current[targetKey] || { text: '', pastes: [] },
      )
      const separator = existing.text
        ? existing.text.endsWith('\n')
          ? '\n'
          : '\n\n'
        : ''
      return writeComposerContent(current, targetKey, {
        text: `${existing.text}${separator}${value}`,
        pastes: existing.pastes,
      })
    }, mustSave, false, !mustSave)
  }

  function removeComposerBlock(targetKey: string, value: string) {
    updateComposerDrafts([targetKey], (current) => {
      const removeBlock = (content: ComposerContent): ComposerContent => {
        const at = content.text.indexOf(value)
        if (at < 0) {
          return content
        }
        let start = at
        let end = at + value.length
        if (content.text.slice(Math.max(0, start - 2), start) === '\n\n') {
          start -= 2
        } else if (content.text.slice(end, end + 2) === '\n\n') {
          end += 2
        }
        return applyComposerEdit(
          content,
          start,
          end,
          { text: '', pastes: [] },
        ).content
      }
      const draft = current[targetKey]
      const existing = durableComposerDraft(
        targetKey,
        draft || { text: '', pastes: [] },
      )
      const content = removeBlock(existing)
      const pendingSubmission = draft?.pendingSubmission
      const pending = pendingSubmission
        ? removeBlock(pendingSubmission)
        : undefined
      if (content === existing && pending === pendingSubmission) {
        return current
      }
      const updated = writeComposerContent(current, targetKey, content)
      return pendingSubmission && pending !== pendingSubmission
        ? {
            ...updated,
            [targetKey]: {
              ...(updated[targetKey] || { text: '', pastes: [] }),
              pendingSubmission: { ...pendingSubmission, ...pending },
            },
          }
        : updated
    })
  }

  function updateAttachment(
    ownerKey: string,
    id: string,
    update: Partial<ComposerAttachment>,
  ) {
    updateComposerAttachments((current) => ({
      ...current,
      [ownerKey]: (current[ownerKey] || []).map((attachment) =>
        attachment.id === id ? { ...attachment, ...update } : attachment,
      ),
    }))
  }

  function currentAttachment(id: string): ComposerAttachment | undefined {
    for (const attachments of Object.values(composerAttachmentsRef.current)) {
      const attachment = attachments.find((candidate) => candidate.id === id)
      if (attachment) {
        return attachment
      }
    }
    return undefined
  }

  /** Whether a file is on its way to this draft, also behind others: sent, held or saved, a message waits for it. */
  function awaitsFile(ownerKey: string): boolean {
    return composerAttachmentsRef.current[ownerKey]?.some(({ status }) => status === 'uploading') === true
  }

  function listedTitle(target: Parameters<TitleOf>[0]): string | undefined {
    return referredSession(sessionsRef.current, computersRef.current, target)?.title
  }

  function reconcileComposerAttachmentRows(ownerKey: string) {
    const storedDraft = composerDraftsRef.current[ownerKey]
    const draft = storedDraft
      ? durableComposerDraft(ownerKey, storedDraft)
      : undefined
    const rows = composerAttachmentsRef.current[ownerKey] || []
    retireAttachments(
      rows.filter(
        (attachment) =>
          attachment.status === 'attached' &&
          attachment.promptText !== undefined &&
          !composerDraftContainsAttachment(draft, attachment, rows),
      ),
    )
  }

  function updateComposerAttachments(
    update: (
      current: Record<string, ComposerAttachment[]>,
    ) => Record<string, ComposerAttachment[]>,
  ) {
    const current = composerAttachmentsRef.current
    const next = update(current)
    if (next === current) {
      return
    }
    composerAttachmentsRef.current = next
    setComposerAttachments(next)
    try {
      const stored = Object.fromEntries(
        Object.entries(next).flatMap(([ownerKey, attachments]) => {
          const storedDraft = composerDraftsRef.current[ownerKey]
          const draft = storedDraft
            ? durableComposerDraft(ownerKey, storedDraft)
            : undefined
          const durable = attachments
            .filter((attachment) =>
              composerDraftContainsAttachment(draft, attachment, attachments, listedTitle),
            )
            .map(({ id, name, size, migratedFrom, promptText, reference, summaryOnly }) => ({
              id,
              name,
              size,
              ...(migratedFrom ? { migratedFrom } : {}),
              ...(promptText ? { promptText } : {}),
              ...(reference ? { reference } : {}),
              ...(summaryOnly ? { summaryOnly } : {}),
            }))
          return durable.length > 0 ? [[ownerKey, durable]] : []
        }),
      )
      if (Object.keys(stored).length > 0) {
        localStorage.setItem(composerAttachmentsStorageKey, JSON.stringify(stored))
      } else {
        localStorage.removeItem(composerAttachmentsStorageKey)
      }
    } catch (caught) {
      setComposerStorageError(
        `Attachment previews could not be saved (${
          caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught)
        }). The attached file path remains in your draft; keep this page open to retain its preview.`,
      )
    }
  }

  function removeAttachment(attachment: ComposerAttachment) {
    if (attachment.status === 'uploading') {
      return
    }
    clipboardPasteBatchesRef.current.delete(attachment.ownerKey)
    if (attachment.promptText) {
      removeComposerBlock(attachment.ownerKey, attachment.promptText)
    }
    if (attachment.file) {
      attachmentFilesRef.current
        .get(attachment.ownerKey)
        ?.delete(attachment.file)
    }
    updateComposerAttachments((current) => {
      const remaining = (current[attachment.ownerKey] || []).filter(
        (candidate) => candidate.id !== attachment.id,
      )
      if (remaining.length > 0) {
        return { ...current, [attachment.ownerKey]: remaining }
      }
      const { [attachment.ownerKey]: _removed, ...rest } = current
      return rest
    })
    window.requestAnimationFrame(() => focusComposer(attachment.ownerKey))
  }

  function attachmentsInContent(
    ownerKey: string,
    content: string,
  ): ComposerAttachment[] {
    return (composerAttachmentsRef.current[ownerKey] || []).filter(
      (attachment) =>
        attachment.status === 'attached' &&
        attachment.promptText !== undefined &&
        content.includes(attachment.promptText),
    )
  }

  function retireAttachments(attachments: ComposerAttachment[]) {
    if (attachments.length === 0) {
      return
    }
    const retiredIds = new Set(attachments.map((attachment) => attachment.id))
    for (const attachment of attachments) {
      const liveAttachment = currentAttachment(attachment.id)
      if (liveAttachment?.file) {
        attachmentFilesRef.current
          .get(liveAttachment.ownerKey)
          ?.delete(liveAttachment.file)
      }
      if (liveAttachment) {
        clipboardPasteBatchesRef.current.delete(liveAttachment.ownerKey)
      }
    }
    updateComposerAttachments((current) => {
      let changed = false
      const next = Object.fromEntries(
        Object.entries(current).flatMap(([ownerKey, currentAttachments]) => {
          const remaining = currentAttachments.filter(
            (attachment) => !retiredIds.has(attachment.id),
          )
          if (remaining.length === currentAttachments.length) {
            return [[ownerKey, currentAttachments]]
          }
          changed = true
          return remaining.length > 0 ? [[ownerKey, remaining]] : []
        }),
      )
      return changed
        ? next
        : current
    })
  }

  function resolveAttachmentTarget(
    targetSession: ManagedSession,
  ): ManagedSession | undefined {
    const requestedKey = sessionKey(targetSession)
    const liveKey = followReplacementsRef.current(requestedKey)
    if (requestedKey === liveKey) {
      return removedSessions.current.has(requestedKey)
        ? undefined
        : targetSession
    }
    return sessionsRef.current.find(
      (candidate) =>
        sessionKey(candidate) === liveKey &&
        candidate.recovery !== undefined,
    )
  }

  function waitForAttachmentTarget(
    targetSession: ManagedSession,
  ): Promise<ManagedSession | undefined> {
    const immediate = resolveAttachmentTarget(targetSession)
    if (immediate) {
      return Promise.resolve(immediate)
    }
    const liveKey = followReplacementsRef.current(sessionKey(targetSession))
    if (!pendingReplacements.current.has(liveKey)) {
      return Promise.resolve(undefined)
    }
    return new Promise((resolve) => {
      const waiters = attachmentTargetWaitersRef.current.get(liveKey) ||
        new Set<(target: ManagedSession | undefined) => void>()
      waiters.add(resolve)
      attachmentTargetWaitersRef.current.set(liveKey, waiters)
    })
  }

  function settleAttachmentTargetWaiters(
    key: string,
    target: ManagedSession | undefined,
  ) {
    const waiters = attachmentTargetWaitersRef.current.get(key)
    if (!waiters) {
      return
    }
    attachmentTargetWaitersRef.current.delete(key)
    for (const resolve of waiters) {
      resolve(target)
    }
  }

  function forgetAttachments(ownerKey: string) {
    attachmentFilesRef.current.delete(ownerKey)
    clipboardPasteBatchesRef.current.delete(ownerKey)
    updateComposerAttachments((current) => {
      if (!current[ownerKey]) {
        return current
      }
      const { [ownerKey]: _removed, ...rest } = current
      return rest
    })
  }

  function discardAttachments(ownerKey: string) {
    discardAttachmentsById(
      (composerAttachmentsRef.current[ownerKey] || []).map(
        (attachment) => attachment.id,
      ),
    )
  }

  function discardAttachmentsById(ids: Iterable<string>) {
    const attachments = Array.from(ids).flatMap((id) => {
      const attachment = currentAttachment(id)
      return attachment ? [attachment] : []
    })
    for (const attachment of attachments) {
      if (attachment.promptText) {
        removeComposerBlock(attachment.ownerKey, attachment.promptText)
      }
    }
    retireAttachments(attachments)
  }

  function moveAttachments(fromKey: string, toKey: string) {
    if (fromKey === toKey) {
      return
    }
    const sourceFiles = attachmentFilesRef.current.get(fromKey)
    if (sourceFiles) {
      const destinationFiles = attachmentFilesRef.current.get(toKey) ||
        new Set<File>()
      for (const file of sourceFiles) {
        destinationFiles.add(file)
      }
      attachmentFilesRef.current.set(toKey, destinationFiles)
      attachmentFilesRef.current.delete(fromKey)
    }
    const clipboardBatch = clipboardPasteBatchesRef.current.get(fromKey)
    if (clipboardBatch) {
      clipboardPasteBatchesRef.current.set(toKey, clipboardBatch)
      clipboardPasteBatchesRef.current.delete(fromKey)
    }
    updateComposerAttachments((current) => {
      const source = current[fromKey]
      if (!source) {
        return current
      }
      const { [fromKey]: _moved, ...rest } = current
      return {
        ...rest,
        [toKey]: [
          ...(current[toKey] || []),
          ...source.map((attachment) => ({
            ...attachment,
            ownerKey: toKey,
            migratedFrom: fromKey,
          })),
        ],
      }
    })
  }

  function rebindAttachments(ownerKey: string, target: ManagedSession) {
    updateComposerAttachments((current) => {
      const attachments = current[ownerKey]
      if (!attachments) {
        return current
      }
      return {
        ...current,
        [ownerKey]: attachments.map((attachment) => ({
          ...attachment,
          computerId: target.computerId,
          sessionId: target.id,
        })),
      }
    })
  }

  function moveComposerDraft(fromKey: string, toKey: string) {
    if (fromKey === toKey) {
      return
    }
    if (submissionsInFlight.current.delete(fromKey)) {
      submissionsInFlight.current.add(toKey)
    }
    if (submissionAnchors.current.delete(fromKey)) {
      submissionAnchors.current.add(toKey)
    }
    updateComposerDrafts([fromKey, toKey], (current) => {
      const source = current[fromKey]
        ? durableComposerDraft(fromKey, current[fromKey])
        : undefined
      const destination = current[toKey]
        ? durableComposerDraft(toKey, current[toKey])
        : undefined
      if (!source) {
        return current
      }
      const { [fromKey]: _removed, ...remaining } = current
      if (destination) {
        // A pending request belongs to its submission, not to the empty
        // composer it left behind. Newer writing at the destination wins the
        // draft, but cannot throw away a submission still awaiting acceptance.
        const merged = source.deliveryUncertain
          ? {
              ...destination,
              ...prependComposerContent(source, destination),
              deliveryUncertain: true,
            }
          : destination
        return {
          ...remaining,
          [toKey]: source.pendingSubmission
            ? { ...merged, pendingSubmission: source.pendingSubmission }
            : merged,
        }
      }
      return { ...remaining, [toKey]: source }
    })
  }

  /** A session that is gone leaves nothing of its reading behind. */
  function forgetKnowledgeSession(key: string) {
    if (clearingSessions.current.has(key)) {
      // The removal carries its replacement, so this is normally unnecessary.
      // A node running an older build sends no link, and hosts update
      // independently, so the clear this client issued still protects itself.
      return
    }
    delete knowledgeScrollTops.current[key]
    if (knowledgeViewOwnerKey.current === key) {
      knowledgeViewOwnerKey.current = undefined
    }
    if (knowledgeRestoredKey.current === key) {
      knowledgeRestoredKey.current = undefined
    }
    if (knowledgeRestoreStartedKey.current === key) {
      knowledgeRestoreStartedKey.current = undefined
    }
    setLocationKnowledgeTarget((current) =>
      current?.key === key ? undefined : current,
    )
    setKnowledgePositions((current) => {
      if (!(key in current)) {
        return current
      }
      const { [key]: _removed, ...remaining } = current
      return remaining
    })
  }

  /** Clearing a conversation gives it a new id; its reading position moves too. */
  function moveKnowledgePosition(fromKey: string, toKey: string) {
    if (fromKey === toKey) {
      return
    }
    // The reading position decides the rest. If the replacement already has
    // one of its own, the ancestor's markers stay where they are: moving them
    // across would point the replacement's own document at a place it never
    // came from, and the position that gets written back would overwrite what
    // the reader actually has open.
    // Decided here and recorded here. Ancestors are claimed one after another
    // in the same batch, and the ref is only refreshed by an effect that runs
    // after all of them, so each claim used to see a replacement that nothing
    // had taken yet. The newest ancestor rightly won the position while an
    // older one still moved the ownership markers across, and the document the
    // reader could see was then written back over the newer position.
    const takesPosition =
      knowledgePositionsRef.current[fromKey] !== undefined &&
      knowledgePositionsRef.current[toKey] === undefined
    if (takesPosition) {
      knowledgePositionsRef.current = {
        ...knowledgePositionsRef.current,
        [toKey]: knowledgePositionsRef.current[fromKey],
      }
    }
    if (knowledgePositionsRef.current[fromKey] !== undefined) {
      const { [fromKey]: _taken, ...rest } = knowledgePositionsRef.current
      knowledgePositionsRef.current = rest
    }
    const offset = knowledgeScrollTops.current[fromKey]
    delete knowledgeScrollTops.current[fromKey]
    if (
      takesPosition &&
      offset !== undefined &&
      knowledgeScrollTops.current[toKey] === undefined
    ) {
      knowledgeScrollTops.current[toKey] = offset
    }
    if (knowledgeRestoredKey.current === fromKey) {
      knowledgeRestoredKey.current = takesPosition ? toKey : undefined
    }
    if (knowledgeViewOwnerKey.current === fromKey) {
      // Without this the replacement treats the document already on screen as
      // another session's, clears it, and fetches it again — and loses it
      // entirely if the root has become unreachable.
      knowledgeViewOwnerKey.current = takesPosition ? toKey : undefined
    }
    if (knowledgeOwnerKey.current === fromKey) {
      knowledgeOwnerKey.current = takesPosition ? toKey : undefined
    }
    setLocationKnowledgeTarget((current) =>
      current?.key === fromKey ? { ...current, key: toKey } : current,
    )
    setKnowledgePositions((current) => {
      const position = current[fromKey]
      const { [fromKey]: _removed, ...remaining } = current
      // Newer reading under the replacement stays; the ancestor only fills a
      // gap it left behind.
      return position && !current[toKey]
        ? { ...remaining, [toKey]: position }
        : remaining
    })
  }

  /**
   * Everything a session carries, moved in one step. Clearing replaces a
   * session's id, and each store that gets forgotten here is something the
   * conversation visibly loses, so they move together rather than one per
   * bug report.
   */
  function migrateSessionState(fromKey: string, toKey: string) {
    if (fromKey === toKey) {
      return
    }
    moveComposerDraft(fromKey, toKey)
    // What is waiting to be sent goes on waiting, for the session it became.
    updateHeldQueues((current) => moveHeldQueue(current, fromKey, toKey))
    moveAttachments(fromKey, toKey)
    // The draft moves, so what it is answering has to move with it. Left
    // behind, an edited recovery arrived under the replacement with no
    // identity, could not clear the marker the replacement still carries, and
    // the prompt it was answering came back.
    moveRestoredDraft(fromKey, toKey)
    const accepted = acceptedSubmissionTokens.current.get(fromKey)
    if (accepted) {
      acceptedSubmissionTokens.current.set(toKey, new Set([
        ...(acceptedSubmissionTokens.current.get(toKey) ?? []), ...accepted,
      ]))
      acceptedSubmissionTokens.current.delete(fromKey)
    }
    moveKnowledgePosition(fromKey, toKey)
    // The ref is moved on here rather than left to the effect that refreshes
    // it. Two clears in a row -- A to B, then B to C, both arriving before that
    // effect runs -- read the same stale list twice, so C was never marked as
    // changed and a settings answer asked for before either clear went on to
    // speak for it and took the silence away.
    if (mutedSessionsRef.current.includes(fromKey)) {
      mutedSessionsRef.current = [
        ...mutedSessionsRef.current.filter((key) => key !== fromKey),
        toKey,
      ]
      recordMuteChange(fromKey, toKey)
    }
    setMutedSessions((current) =>
      current.includes(fromKey)
        ? [...current.filter((key) => key !== fromKey), toKey]
        : current,
    )
    // The hub carries this too; moving it here keeps the replacement out of
    // the list until that snapshot arrives.
    setHiddenSessionKeys((current) => {
      if (!current.has(fromKey)) return current
      const next = new Set(current)
      next.delete(fromKey)
      next.add(toKey)
      return next
    })
  }

  function focusComposer(targetKey: string | undefined, cursor?: number): boolean {
    const current = selectedRef.current
    // A session still starting has a composer too, under its pending id.
    const showing = (key: string) => current
      ? sessionKey(current) === key
      : isPendingSessionKey(key) && selectedKeyStateRef.current === key
    if (
      !targetKey ||
      !showing(targetKey) ||
      document.querySelector('.dialog[aria-modal="true"]')
    ) {
      return false
    }

    const textarea = composerRef.current
    if (
      !textarea ||
      textarea.disabled ||
      textarea.readOnly ||
      textarea.closest('[hidden], [inert]')
    ) {
      return false
    }
    window.requestAnimationFrame(() => {
      const latest = selectedRef.current
      if (
        (latest ? sessionKey(latest) !== targetKey : selectedKeyStateRef.current !== targetKey) ||
        latest?.pendingPermission ||
        latest?.pendingUserInput ||
        composerRef.current !== textarea ||
        !textarea.isConnected ||
        textarea.disabled ||
        textarea.readOnly ||
        textarea.closest('[hidden], [inert]') ||
        document.querySelector('.dialog[aria-modal="true"]')
      ) {
        return
      }

      textarea.focus({ preventScroll: true })
      const end = cursor === undefined
        ? textarea.value.length
        : composerInputValue(
            (composerDraftsRef.current[targetKey]?.text || '').slice(0, cursor),
          ).length
      textarea.setSelectionRange(end, end)
    })
    return true
  }

  function focusActiveSessionComposer(): boolean {
    const current = selectedRef.current
    if (
      !current ||
      current.pendingPermission ||
      current.pendingUserInput ||
      (sidebarOpen && drawerIsOverlay())
    ) {
      return false
    }
    return focusComposer(sessionKey(current))
  }

  const activeCatalogRoot =
    roots.find((root) => root.id === activeRootId) ||
    (
      selected &&
      selectedKnowledgeBinding &&
      selectedKnowledgeBinding.rootId === activeRootId
        ? selectedKnowledgeBinding.root
        : undefined
    )
  const activeRoot = activeCatalogRoot
    ? scopedKnowledgeRoot(
        activeCatalogRoot,
        selected &&
        selectedKnowledgeBinding?.rootId === activeRootId
          ? activeKnowledgeBasePath
          : knowledgeRootPath,
      )
    : undefined
  const displayedKnowledgeRoot = selected
    ? (() => {
        const root =
          roots.find((candidate) => candidate.id === expectedKnowledgeRootId) ||
          selectedKnowledgeBinding?.root
        return root
          ? scopedKnowledgeRoot(root, sessionKnowledgeBasePath)
          : undefined
      })()
    : activeRoot
  const knowledgeRootStatus = !selected
    ? 'Knowledge library'
    : !sessionRootReady
      ? sessionKnowledgeRoot.error ? 'Could not load the saved root' : 'Loading this session\'s root'
      : sessionRootUnavailable
        ? 'Saved folder unavailable'
        : sessionKnowledgeRoot.binding?.rootId
          ? 'Saved for this session'
          : expectedKnowledgeRootId
            ? 'Remembered in this browser'
            : 'No root assigned'
  const rootPickerCurrent = rootPicker?.ownerKey === selectedKey &&
    Boolean(rootPicker?.session) === hasSelectedSession
  const rootDialogError = rootPicker && rootPickerError?.id === rootPicker.id
    ? rootPickerError.message
    : rootPickerCurrent ? sessionKnowledgeRoot.error : undefined
  const knowledgeAskUnavailableReason = activeRoot
    ? !selected || selected.computerId !== activeRoot.computerId
      ? `Open a session on ${activeRoot.computerName} to ask about this file.`
      : !computers.some(
          (computer) => computer.id === activeRoot.computerId && computer.online,
        )
        ? `Reconnect ${activeRoot.computerName} to ask about this file.`
        : undefined
    : undefined

  /**
   * Where the Knowledge panel is browsing, on the computer that owns it. The
   * tree works in paths relative to the root, and the session has to be told
   * an absolute one.
   */
  const browsedFolderPath =
    activeRoot && knowledgePath && knowledgePath !== knowledgeRootPath
      ? `${activeRoot.path.replace(/\/$/, '')}/${knowledgePath}`
      : activeRoot?.path
  // Moving the session means asking the CLI to change directory. That works
  // for any session the workspace browser would move, so the rules are the
  // same as its own: the root has to be on the session's computer, and the
  // agent has to be idle, because the command is sent rather than queued.
  const selectedMoveBusy =
    selected?.status === 'running' || selected?.status === 'waiting'
  const canMoveSessionHere = Boolean(
    selected &&
      browsedFolderPath &&
      // Claude refuses every slash command, so `/cwd` cannot land there and
      // offering the move only produces a failure.
      selected.provider !== 'claude' &&
      activeRoot &&
      activeRoot.computerId === selected.computerId &&
      browsedFolderPath !== selected.cwd,
  )

  async function moveSessionToBrowsedFolder() {
    if (
      !selected ||
      !browsedFolderPath ||
      movingSessionFolder ||
      selectedMoveBusy
    ) {
      return
    }
    setMovingSessionFolder(true)
    setError(undefined)
    try {
      // A knowledge root may sit anywhere the user can read, but a session
      // working directory is where an agent executes and stays confined to the
      // configured roots. `/cwd` reaches the CLI unchecked, so the boundary has
      // to be enforced here, on the computer that owns the root.
      const target = (
        await validateSessionDirectory(selected.computerId, browsedFolderPath)
      ).trim()
      if (!target) {
        throw new Error('The selected folder could not be validated')
      }
      if (/[\r\n]/.test(target)) {
        throw new Error('Folder paths cannot contain line breaks')
      }
      // Validation is a round trip to the owning computer, and a turn can
      // start while it is in flight -- from another reader, or from the
      // terminal itself. `/cwd` is sent rather than queued, so checking only
      // before the wait would type into a pane that is now working.
      const nowBusy = selectedRef.current
      if (
        nowBusy &&
        sessionKey(nowBusy) === sessionKey(selected) &&
        (nowBusy.status === 'running' || nowBusy.status === 'waiting')
      ) {
        throw new Error('Wait for the current agent turn to finish')
      }
      const updated = await executeCommand(selected.computerId, selected.id, {
        command: `/cwd ${target}`,
      })
      setSessions((current) => upsertSession(current, updated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setMovingSessionFolder(false)
    }
  }

  useLayoutEffect(() => {
    const request = knowledgeFocusRequest.current
    knowledgeFocusRequest.current = undefined
    const panel = knowledgePanelRef.current
    const active = document.activeElement
    const previousEntry = knowledgeEntryRef.current
    const opener = knowledgeOpenerRef.current
    if (knowledgeMode === 'hidden') {
      knowledgeEntryRef.current = undefined
      knowledgeOpenerRef.current = null
    }
    if (desktopLayout || sidebarOpen || settingsOpen || shellView ||
        (oracleOpen && oracleIndicator.available) ||
        document.querySelector('[role="dialog"][aria-modal="true"], [role="alertdialog"]')) {
      knowledgeEntryRef.current = undefined
      return
    }

    function focus(element: HTMLElement | null | undefined): boolean {
      if (!element?.isConnected ||
          element.closest('[hidden], [inert], .sidebar:not(.sidebar--open)') ||
          element.checkVisibility?.({ checkVisibilityCSS: true }) === false) return false
      element.focus({ preventScroll: true })
      return document.activeElement === element
    }

    if (request && active !== request.origin && active !== document.body) return
    if (knowledgeMode === 'hidden') {
      if (request && !request.opening && !focus(opener)) focus(knowledgeTriggerRef.current)
    } else if (panel) {
      const entry = panel.querySelector<HTMLElement>(knowledgeFile ? '.knowledge-reader__back' : '.knowledge-panel__files')
      // Loading the saved document replaces the phone panel's entry control.
      const replacingFocusedEntry = previousEntry && entry !== previousEntry &&
        (active === previousEntry || active === document.body)
      if (request?.opening || replacingFocusedEntry) {
        if (entry && focus(entry)) knowledgeEntryRef.current = entry
        else if (focus(panel)) knowledgeEntryRef.current = panel
      }
    }
  }, [desktopLayout, knowledgeFile, knowledgeMode, oracleIndicator.available, oracleOpen, settingsOpen, shellView, sidebarOpen])

  function setKnowledgeMode(mode: KnowledgePanelMode) {
    if (v2Desktop && mode !== 'hidden') {
      setClosedPanel(undefined)
      setOverlayOracleOpen(false)
    }
    if (knowledgeMode === 'hidden' && mode !== 'hidden') {
      promptForEmptyKnowledgeRoot.current = true
    } else if (mode === 'hidden') {
      promptForEmptyKnowledgeRoot.current = false
    }
    if (mode !== 'hidden') {
      knowledgeOpenModeRef.current = mode
      writeStored(
        'agentic-remote:knowledge-open-mode',
        JSON.stringify(mode),
      )
    }
    const file = knowledgeFileStateRef.current
    const visibleModeChanged =
      knowledgeMode !== 'hidden' &&
      mode !== 'hidden' &&
      mode !== knowledgeMode
    const sessionlessReopen =
      knowledgeMode === 'hidden' &&
      mode !== 'hidden' &&
      !selectedKey
    if (
      (visibleModeChanged || sessionlessReopen) &&
      !knowledgeLoadingRef.current &&
      !knowledgeRestoreStartedKey.current &&
      activeRootId &&
      file
    ) {
      void reloadKnowledgeFile(activeRootId, file.path)
    }
    setKnowledgeModeState(mode)
  }

  useEffect(() => {
    if (
      !promptForEmptyKnowledgeRoot.current ||
      knowledgeMode === 'hidden' ||
      !knowledgeRootsLoaded
    ) {
      return
    }
    const selectedComputerOnline =
      selected &&
      computers.some(
        (computer) =>
          computer.id === selected.computerId && computer.online,
      )
    if (roots.length === 0 && selected && selectedComputerOnline && !sessionKnowledgeRoot.binding) {
      return
    }
    promptForEmptyKnowledgeRoot.current = false
    if (roots.length === 0 && selected && selectedComputerOnline) {
      setAddRootInitialLocation({
        computerId: selected.computerId,
        path: selected.cwd,
      })
      rootCreationOwner.current = { key: selectedKey, revision: sessionKnowledgeRoot.binding?.revision }
      setAddRootOpen(true)
    }
  }, [computers, knowledgeMode, knowledgeRootsLoaded, roots.length, selected, selectedKey, sessionKnowledgeRoot.binding])

  /** What a shortcut answers to now, for anything that tells the reader. */
  // Read rather than written out, or a remapped shortcut goes on being
  // advertised by keys that no longer do anything.
  function shortcutKeys(id: ShortcutId): string {
    const entry = shortcuts.find((candidate) => candidate.id === id)
    return entry ? bindingLabel(entry.binding) : ''
  }

  /**
   * Puts away whatever is on top, and says whether there was anything.
   */
  // In the order they are stacked, so one press puts away one thing: the
  // dialog over the panel before the panel, the panel before the drawer
  // behind it.
  //
  // A permission request and a question from the agent are deliberately not
  // here. Both are waiting on an answer, and dismissing one leaves the session
  // stopped with nothing on screen to say why.
  function closeTopmostLayer(target?: EventTarget | null): boolean {
    if (addRootOpen) {
      rootCreationOwner.current = undefined
      setAddRootOpen(false)
      return true
    }
    if (rootRemovalTarget) {
      setRootRemovalTarget(undefined)
      return true
    }
    if (rootPicker) {
      closeRootPicker()
      return true
    }
    if (resourcesView) {
      closeSessionResources()
      return true
    }
    const dialogs: [boolean, () => void][] = [
      [Boolean(shellView), closeShellView],
      [Boolean(closeRequestSession), () => setCloseRequest(undefined)],
      [recentlyClosedOpen, () => setRecentlyClosedOpen(false)],
      [newSessionOpen, closeNewSession],
      [Boolean(forkRequest), closeForkSession],
      [settingsOpen, closeAppSettings],
      [statuslineOpen, () => setStatuslineOpen(false)],
      [runtimeOpen, () => setRuntimeOpen(false)],
      [backgroundTasksOpen, () => setBackgroundTasksOpen(false)],
      [renameOpen, () => setRenameOpen(false)],
      [categoryDialogOpen, () => setCategoryDialog(undefined)],
      [cwdOpen, () => setCwdOpen(false)],
      [workspaceOpen, () => setWorkspaceOpen(false)],
    ]
    const open = dialogs.find(([isOpen]) => isOpen)
    if (open) {
      open[1]()
      return true
    }
    if (phoneOracleOpen) {
      setOracleOpen(false)
      return true
    }
    // Before the knowledge panel, but only where it is actually an overlay.
    // Widening the window past the breakpoint leaves the drawer flag set while
    // the sidebar is simply part of the layout, and Escape then spent the
    // press on something invisible instead of closing what was in front.
    if (sidebarOpen && drawerIsOverlay()) {
      dismissSidebar()
      return true
    }
    // The side-question dock belongs to the conversation, so it goes before
    // a knowledge panel beside it -- unless the panel is over the
    // conversation or is where the reader is.
    if (v2Desktop && activeTab && target instanceof Element && target.closest('#side-panel, .reader-resizer')) {
      hideSidePanel()
      return true
    }
    const inKnowledge = target instanceof Element && Boolean(target.closest('.knowledge-panel'))
    if (askingAside && knowledgeMode !== 'expanded' && !inKnowledge) {
      closeSideQuestion()
      return true
    }
    if (knowledgeMode !== 'hidden') {
      closeKnowledgePanel()
      return true
    }
    if (askingAside) {
      closeSideQuestion()
      return true
    }
    return false
  }

  function openKnowledgePanel(mode: VisibleKnowledgePanelMode, keyboard: boolean, trigger?: HTMLElement) {
    if (!desktopLayout && knowledgeMode === 'hidden') {
      const origin = document.activeElement
      knowledgeOpenerRef.current = trigger ?? (origin instanceof HTMLElement && origin !== document.body ? origin : null)
      if (keyboard) knowledgeFocusRequest.current = { opening: true, origin }
    }
    setKnowledgeMode(mode)
  }

  function closeKnowledgePanel() {
    if (v2Desktop) {
      hideSidePanel()
      return
    }
    const origin = document.activeElement
    const inClosedFiles = !sidebarOpen && sidebarView === 'knowledge' && sidebarRef.current?.contains(origin)
    if (!desktopLayout && (knowledgePanelRef.current?.contains(origin) ||
        inClosedFiles || (origin === document.body && knowledgeOpenerRef.current))) {
      knowledgeFocusRequest.current = { opening: false, origin }
    }
    setKnowledgeMode('hidden')
  }

  function hideSidePanel(restoreFocus = true) {
    panelTabFocusRequest.current = false
    showPending.current = false
    if (knowledgeLoadingRef.current) {
      knowledgeRequest.current += 1
      setKnowledgeLoading(false)
    }
    setClosedPanel(activeTab)
    setKnowledgeMode('hidden')
    setOverlayOracleOpen(false)
    if (restoreFocus) requestAnimationFrame(() => panelTrigger.current?.focus({ preventScroll: true }))
  }

  function selectPanelTab(tab: PanelTab) {
    // Choosing a tab outright ends Knowledge standing in, while a file it was
    // reading still arrives in the background.
    setStandInOpen(undefined)
    setOverlayOracleOpen(false)
    setClosedPanel(undefined)
    setKnowledgeMode(tab === 'knowledge' ? knowledgeOpenModeRef.current : 'hidden')
  }

  function showSidePanel() {
    // Until the hub says Oracle is unavailable, Oracle's tab is the one to
    // reopen: the panel opens on it as soon as it loads. A load that failed
    // is not that answer, so Knowledge only stands in until a retry succeeds.
    const knowledge = closedPanel === 'knowledge' || Boolean(oracleIndicator.confirmedUnavailable)
    showPending.current = !knowledge && !oracleIndicator.available
    selectPanelTab(knowledge ? 'knowledge' : 'oracle')
    panelTabFocusRequest.current = true
  }
  // If the hub says Oracle is unavailable, Knowledge becomes the chosen tab,
  // so it stays open across the phone breakpoint like any tab the user picked.
  const selectPanelTabRef = useRef(selectPanelTab)
  selectPanelTabRef.current = selectPanelTab
  // So does a file opened in Knowledge while it stands in for Oracle, once it
  // arrives, so Oracle loading later leaves that file in front. Knowledge
  // stays as shown, without replacing the layout it is saved to open in.
  useLayoutEffect(() => {
    if (!standInOpen?.arrived) return
    setStandInOpen(undefined)
    if (!v2Desktop || readerMode !== 'hidden' || knowledgeMode === 'hidden') return
    showPending.current = false
    panelTabFocusRequest.current = false
    setOverlayOracleOpen(false)
    setKnowledgeModeState(knowledgeMode)
  }, [standInOpen, v2Desktop, readerMode, knowledgeMode])
  // A file read abandoned before it arrives, as by another folder, a closed
  // panel or a removed root, leaves Knowledge only standing in.
  useEffect(() => {
    if (!knowledgeLoading) setStandInOpen((held) => (held && !held.arrived ? undefined : held))
  }, [knowledgeLoading])
  // Whether focus was last in Knowledge's pane, even once what held it is
  // gone. A click elsewhere that only blurs it means the user has moved on.
  const focusWasInKnowledge = useRef(false)
  useEffect(() => {
    const inKnowledge = (target: EventTarget | null) => target instanceof Node &&
      Boolean(document.getElementById('pane-knowledge')?.contains(target))
    const track = (event: FocusEvent) => {
      focusWasInKnowledge.current = inKnowledge(event.target)
    }
    const leave = (event: PointerEvent) => {
      const target = event.target
      if (inKnowledge(target) ||
        (target instanceof Node && document.getElementById('tab-knowledge')?.contains(target))) return
      focusWasInKnowledge.current = false
      // Nor does a hand-off to a side-panel tab outlast it, though a click on
      // Show side panel sets its own afterwards.
      panelTabFocusRequest.current = false
    }
    document.addEventListener('focusin', track)
    document.addEventListener('pointerdown', leave, true)
    return () => {
      document.removeEventListener('focusin', track)
      document.removeEventListener('pointerdown', leave, true)
    }
  }, [])
  useLayoutEffect(() => {
    if (!showPending.current) return
    if (oracleIndicator.available) showPending.current = false
    else if (oracleIndicator.confirmedUnavailable) {
      showPending.current = false
      selectPanelTabRef.current('knowledge')
    }
  }, [oracleIndicator.available, oracleIndicator.confirmedUnavailable])
  useLayoutEffect(() => {
    // Show side panel asked for the desktop panel, not for the phone's reader.
    if (v2Desktop) return
    showPending.current = false
    panelTabFocusRequest.current = false
  }, [v2Desktop])
  useLayoutEffect(() => {
    const request = panelTabFocusRequest.current
    const active = document.activeElement
    // Focus left in Knowledge as it gives way to Oracle, whether or not Show
    // side panel opened it, goes to Oracle's tab rather than being lost or
    // staying on Knowledge's unselected tab.
    const leftInKnowledge = activeTab === 'oracle' && Boolean(active &&
      (active === document.getElementById('tab-knowledge') ||
        document.getElementById('pane-knowledge')?.contains(active) ||
        (active === document.body && focusWasInKnowledge.current)))
    if (!activeTab || (!request && !leftInKnowledge)) return
    panelTabFocusRequest.current = false
    if (active !== document.body && active !== request && !leftInKnowledge) return
    const tab = document.querySelector<HTMLElement>('#side-panel [aria-selected="true"]')
    tab?.focus({ preventScroll: true })
    if (showPending.current && tab) panelTabFocusRequest.current = tab
  }, [activeTab])

  function setOracleOpen(open: boolean) {
    if (!v2Desktop) setOverlayOracleOpen(open)
    else if (open) selectPanelTab('oracle')
    else hideSidePanel()
  }

  function toggleOracle() {
    if (v2Desktop && !oracleOpen) setOracleFocusRequest((request) => request + 1)
    setOracleOpen(!oracleOpen)
  }

  function showDesktopSessions() {
    if (sessionsCollapsed) hideSidePanel(false)
    if (settingsOpen) leaveSettingsForRail('sessions')
    else requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLInputElement>('.session-search input')?.focus())
  }

  function toggleKnowledgePanel(keyboard = false, trigger?: HTMLElement) {
    if (knowledgeMode === 'hidden') openKnowledgePanel(knowledgeOpenModeRef.current, keyboard, trigger)
    else closeKnowledgePanel()
  }

  function toggleKnowledgeExpanded(keyboard = false) {
    // Expanding from a closed panel opens it directly at full width, so one
    // shortcut is enough to start reading.
    openKnowledgePanel(knowledgeMode === 'expanded' ? 'docked' : 'expanded', keyboard)
  }

  function openSidebar(view: 'sessions' | 'knowledge') {
    if (v2Desktop && view === 'knowledge') {
      knowledgeTreeRef.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()
      return
    }
    setSidebarView(view)
    setSidebarOpen(true)
  }

  function openRootPicker() {
    const choice: KnowledgeRootChoice = selected &&
      selectedKnowledgeBinding?.rootId
      ? {
          kind: 'root',
          rootId: selectedKnowledgeBinding.rootId,
          rootPath: sessionKnowledgeBasePath,
        }
      : displayedKnowledgeRoot
        ? {
            kind: 'root',
            rootId: displayedKnowledgeRoot.id,
            rootPath: knowledgeRootPath,
          }
        : selected
          ? { kind: 'working-folder', rootPath: knowledgeRootPath }
          : { kind: 'none' }
    setRootPicker({
      id: ++rootPickerSequence.current,
      ownerKey: selectedKey,
      revision: sessionKnowledgeRoot.binding?.revision,
      session: selected ? {
        id: selected.id,
        computerId: selected.computerId,
        computerName: selected.computerName,
        title: selected.title,
        cwd: selected.cwd,
      } : undefined,
    })
    setRootChoice(choice.kind === 'none' && !selected ? undefined : choice)
    setRootPickerError(undefined)
  }

  function closeRootPicker() {
    if (rootPickerSavingRef.current) {
      rootCreationOwner.current = undefined
    }
    setRootPicker(undefined)
  }

  function beginRootCreation(location?: { computerId: string; path: string }, revision?: number) {
    rootCreationOwner.current = { key: selectedKey, revision: revision ?? sessionKnowledgeRoot.binding?.revision }
    if (selected && !sessionKnowledgeRoot.binding) sessionKnowledgeRoot.refresh()
    promptForEmptyKnowledgeRoot.current = false
    setRootPicker(undefined)
    setAddRootInitialLocation(location)
    setAddRootOpen(true)
  }

  async function applyRootChoice() {
    if (!rootPicker || !rootChoice || rootPickerSavingRef.current) return
    if (!rootPickerCurrent) {
      setRootPickerError({
        id: rootPicker.id,
        message: 'The selected session changed. Reopen this chooser before changing its root.',
      })
      return
    }
    rootPickerSavingRef.current = true
    setRootPickerSaving(true)
    setRootPickerError(undefined)
    const ownerKey = rootPicker.ownerKey
    const expectedRevision = rootPicker.revision ?? sessionKnowledgeRoot.binding?.revision
    try {
      if (rootChoice.kind === 'working-folder') {
        if (!rootPicker.session) throw new Error('Choose a session before using its working folder.')
        rootCreationOwner.current = { key: ownerKey, revision: expectedRevision }
        await createRoot(
          rootPicker.session.computerId,
          rootPicker.session.cwd,
          expectedRevision,
          rootChoice.rootPath,
        )
      } else if (rootPicker.session) {
        await sessionKnowledgeRoot.saveRoot(
          rootChoice.kind === 'none' ? null : rootChoice.rootId,
          expectedRevision,
          rootChoice.kind === 'none'
            ? knowledgeRootPath
            : rootChoice.rootPath,
        )
      } else if (rootChoice.kind === 'root') {
        if (!(await selectRoot(rootChoice.rootId))) return
      }
      setRootPicker((current) => current?.id === rootPicker.id ? undefined : current)
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      setRootPickerError({ id: rootPicker.id, message })
      setError(`Could not save the Knowledge root for ${rootPicker.session?.title || 'the library'}: ${message}`)
      if (caught instanceof SessionKnowledgeRequestError && caught.binding) {
        const latest = caught.binding
        if (`${latest.computerId}:${latest.sessionId}` === ownerKey) {
          setRootPicker((current) => current?.ownerKey === ownerKey
            ? { ...current, revision: latest.revision } : current)
        }
      }
    } finally {
      rootPickerSavingRef.current = false
      setRootPickerSaving(false)
    }
  }

  async function saveRootPickerFolder(location: {
    computerId: string
    path: string
  }) {
    if (!rootPicker?.session || rootPickerSavingRef.current || !rootPickerCurrent) return
    rootPickerSavingRef.current = true
    setRootPickerSaving(true)
    setRootPickerError(undefined)
    const ownerKey = rootPicker.ownerKey
    const expectedRevision =
      rootPicker.revision ?? sessionKnowledgeRoot.binding?.revision
    try {
      rootCreationOwner.current = { key: ownerKey, revision: expectedRevision }
      await createRoot(
        location.computerId,
        location.path,
        expectedRevision,
        knowledgeRootPath,
      )
      setRootPicker((current) =>
        current?.id === rootPicker.id ? undefined : current,
      )
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      setRootPickerError({ id: rootPicker.id, message })
      setError(`Could not save this Knowledge root: ${message}`)
    } finally {
      rootPickerSavingRef.current = false
      setRootPickerSaving(false)
    }
  }

  async function retrySessionKnowledge() {
    appliedSessionRootScope.current = undefined
    knowledgeRestoredKey.current = undefined
    knowledgeRequest.current += 1
    sessionKnowledgeRoot.refresh()
    try {
      await loadKnowledgeRoots()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  function stepSession(direction: -1 | 1) {
    const next = stepVisibleSession(navigationView.visible, selectedKeyStateRef.current, direction)
    if (next) {
      selectSession(next)
    }
  }

  // Stable identity: a new loader each render would remount every image and
  // restart its download.
  const loadKnowledgeAsset = useCallback(
    (assetPath: string) => activeKnowledgeBasePath === knowledgeRootPath
      ? readKnowledgeFile(activeRootId || '', assetPath)
      : readKnowledgeFile(
          activeRootId || '',
          assetPath,
          activeKnowledgeBasePath,
        ),
    [activeKnowledgeBasePath, activeRootId],
  )

  function knowledgeBasePathFor(rootId: string): string {
    return selected && sessionKnowledgeRoot.binding?.rootId === rootId
      ? sessionKnowledgeBasePath
      : knowledgeRootPath
  }

  function rememberedKnowledgeExpansion(
    rootId: string,
    basePath: string,
  ): string[] {
    return (
      restoredKnowledgeExpansion.current[
        knowledgeExpansionKey(rootId, basePath)
      ] ||
      (basePath === knowledgeRootPath
        ? restoredKnowledgeExpansion.current[rootId]
        : undefined) ||
      []
    ).slice(0, 24)
  }

  async function loadKnowledgeFolder(
    rootId: string,
    path: string,
    generation = knowledgeRequest.current,
    throwOnError = false,
  ): Promise<WorkspaceListing | undefined> {
    if (generation !== knowledgeRequest.current) return undefined
    const requestId = ++knowledgeFolderRequestId.current
    knowledgeFolderLoads.current.set(path, requestId)
    if (path === knowledgeRootPath) {
      knowledgeRootLoadGeneration.current = generation
    }
    const currentRequest = () =>
      generation === knowledgeRequest.current &&
      knowledgeFolderLoads.current.get(path) === requestId
    const ownsLoading = (folders: KnowledgeFolders) => {
      const latest = knowledgeFolderLoads.current.get(path)
      return folders[path]?.loadingRequest === requestId &&
        (latest === undefined || latest === requestId)
    }
    setKnowledgeFolders((current) => ({
      ...current,
      [path]: { ...current[path], loading: true, loadingRequest: requestId, error: undefined },
    }))
    try {
      const basePath = knowledgeBasePathFor(rootId)
      const listing = basePath === knowledgeRootPath
        ? await listKnowledgeEntries(rootId, path)
        : await listKnowledgeEntries(rootId, path, basePath)
      // Switching roots invalidates every folder in flight, so a late reply
      // cannot graft one root's entries onto another root's tree.
      if (!currentRequest()) {
        return undefined
      }
      setKnowledgeFolders((current) => {
        if (generation !== knowledgeRequest.current || !ownsLoading(current)) return current
        return { ...current, [path]: { listing, loading: false } }
      })
      return listing
    } catch (caught) {
      if (currentRequest()) {
        // Kept beside the folder that failed: one unreachable branch must not
        // blank the rest of the tree.
        setKnowledgeFolders((current) => {
          if (generation !== knowledgeRequest.current || !ownsLoading(current)) return current
          return {
            ...current,
            [path]: {
              ...current[path],
              error: caught instanceof Error ? caught.message : String(caught),
            },
          }
        })
        if (throwOnError) throw caught
      }
      return undefined
    } finally {
      // View changes reject the payload, but do not leave this request's
      // cached branch busy. A newer request or root owns its own flag.
      if (knowledgeFolderLoads.current.get(path) === requestId) {
        knowledgeFolderLoads.current.delete(path)
        setKnowledgeFolders((current) => {
          if (!ownsLoading(current)) return current
          const { loadingRequest: _request, ...folder } = current[path]
          return { ...current, [path]: { ...folder, loading: false } }
        })
      }
    }
  }

  /** Loads every folder above `path`, so a deep target is actually reachable. */
  async function loadKnowledgeChain(
    rootId: string,
    path: string,
    generation = knowledgeRequest.current,
    loaded: KnowledgeFolders = knowledgeFolders,
  ): Promise<boolean> {
    for (const folder of [knowledgeRootPath, ...knowledgePathChain(path)]) {
      if (loaded[folder]?.listing) {
        continue
      }
      const listing = await loadKnowledgeFolder(rootId, folder, generation)
      if (generation !== knowledgeRequest.current) {
        return false
      }
      if (!listing) {
        return false
      }
    }
    return true
  }

  async function toggleKnowledgeFolder(path: string) {
    knowledgeHydrated.current = true
    const rootId = activeRootId
    if (!rootId) {
      return
    }
    // Opening or closing a branch is the reader choosing where to be, so a
    // restore still on its way is abandoned rather than allowed to land on
    // top of that choice.
    cancelKnowledgeRestore()
    const collapsing = expandedKnowledge.includes(path)
    // An expanded branch becomes the current folder. Following a collapse
    // keeps the breadcrumb pointing at something the tree still shows.
    const folder = !collapsing
      ? path
      : knowledgePath === path || knowledgePath.startsWith(`${path}/`)
        ? knowledgePathChain(path).slice(0, -1).pop() || knowledgeRootPath
        : knowledgePath
    moveKnowledgeFolder(folder)
    if (collapsing) {
      setExpandedKnowledge((current) => collapseKnowledgeFolder(current, path))
      return
    }
    setExpandedKnowledge((current) => expandKnowledgeFolder(current, path))
    if (!knowledgeFolders[path]?.listing) {
      await loadKnowledgeFolder(rootId, path)
    }
  }

  async function openKnowledgeFolder(
    path = knowledgeRootPath,
    rootId = activeRootId,
    fromRestore = false,
    loadedOverride?: KnowledgeFolders,
  ): Promise<boolean> {
    knowledgeHydrated.current = true
    if (!rootId) {
      return false
    }
    if (!fromRestore) {
      if (
        knowledgeFileStateRef.current ||
        (locationKnowledgeTarget &&
          locationKnowledgeTarget.key === selectedKey)
      ) {
        historyIntentRef.current = 'push'
        setLocationKnowledgeTarget(undefined)
      }
      // A file still being read belongs to where the reader just left, so it
      // is abandoned rather than allowed to arrive over the new folder. A
      // restore navigating its own steps must not invalidate itself.
      cancelKnowledgeRestore()
      knowledgeRequest.current += 1
      setKnowledgeLoading(false)
    }
    setExpandedKnowledge((current) => expandKnowledgeFolder(current, path))
    setKnowledgePath(path)
    setKnowledgeFile(undefined)
    return loadKnowledgeChain(
      rootId,
      path,
      knowledgeRequest.current,
      loadedOverride,
    )
  }


  /**
   * Abandons a restore that is still loading, so the folder or file the reader
   * just chose is not replaced when the remembered one finally arrives. The
   * session still counts as restored: its position is now whatever was chosen.
   */
  function cancelKnowledgeRestore() {
    // The reader is choosing what to show, so this session owns the view.
    // Before there is a session, the panel itself owns it: leaving it unowned
    // would let the first session inherit a document it never opened.
    knowledgeViewOwnerKey.current = knowledgePanelKey
    if (!knowledgeRestoreStartedKey.current) {
      return
    }
    knowledgeRequest.current += 1
    knowledgePendingScrollKey.current = undefined
    knowledgeRestoredKey.current = knowledgeRestoreStartedKey.current
    knowledgeRestoreStartedKey.current = undefined
  }

  // In the desktop side panel, moving the current folder abandons a file
  // still being read, as opening a folder does, rather than letting it
  // arrive over the new one.
  function moveKnowledgeFolder(folder: string, abandonRead = folder !== knowledgePath) {
    if (v2Desktop && abandonRead && knowledgeLoadingRef.current) {
      knowledgeFileRead.current += 1
      setKnowledgeLoading(false)
    }
    setKnowledgePath(folder)
  }

  function collapseKnowledgeTree() {
    cancelKnowledgeRestore()
    setExpandedKnowledge([])
    // Collapsing every branch is choosing where to be, as opening a folder
    // is, so the read is abandoned even when the root was already current.
    moveKnowledgeFolder(knowledgeRootPath, true)
  }

  async function refreshKnowledgeFolder(path = knowledgePath) {
    if (!activeRootId) {
      setError('Choose a knowledge root before refreshing files.')
      return
    }
    cancelKnowledgeRestore()
    await loadKnowledgeFolder(activeRootId, path)
  }

  function knowledgeTreeKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(
        event.key,
      )
    ) {
      return
    }
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="treeitem"]',
      ),
    )
    if (items.length === 0) {
      return
    }
    const index = items.indexOf(
      document.activeElement as HTMLButtonElement,
    )
    const focusAt = (next: number) => {
      items[Math.min(Math.max(next, 0), items.length - 1)]?.focus()
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      focusAt(event.key === 'ArrowDown' ? index + 1 : index - 1)
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      focusAt(event.key === 'Home' ? 0 : items.length - 1)
      return
    }
    const current = index >= 0 ? items[index] : undefined
    const path = current?.dataset.knowledgePath
    if (!current || !path) {
      return
    }
    const expanded = current.getAttribute('aria-expanded')
    event.preventDefault()
    if (event.key === 'ArrowRight') {
      // Right opens a closed folder, then steps into what it revealed.
      if (expanded === 'false') {
        void toggleKnowledgeFolder(path)
      } else if (expanded === 'true') {
        focusAt(index + 1)
      }
      return
    }
    if (expanded === 'true') {
      void toggleKnowledgeFolder(path)
      return
    }
    const parent = knowledgePathChain(path).slice(0, -1).pop()
    items
      .find((item) => item.dataset.knowledgePath === parent)
      ?.focus()
  }

  async function openKnowledgeFile(
    path: string,
    rootOverride?: string,
    fromRestore = false,
    fragment?: string,
    keyboardSelection = false,
  ): Promise<boolean> {
    knowledgeHydrated.current = true
    const rootId = rootOverride || activeRootId
    if (!rootId) {
      return false
    }
    if (!fromRestore) {
      cancelKnowledgeRestore()
    }
    // A restore reads under the generation it started with, so its own steps
    // never invalidate it; anything user-driven starts a new one.
    const request = fromRestore
      ? knowledgeRequest.current
      : ++knowledgeRequest.current
    const read = ++knowledgeFileRead.current
    const current = () => request === knowledgeRequest.current && read === knowledgeFileRead.current
    const standIn = !fromRestore && v2Desktop && readerMode === 'hidden' && knowledgeMode !== 'hidden'
    if (standIn) setStandInOpen({ read, arrived: false })
    setKnowledgeLoading(true)
    setError(undefined)
    try {
      const basePath = knowledgeBasePathFor(rootId)
      const opened = basePath === knowledgeRootPath
        ? await readKnowledgeFile(rootId, path)
        : await readKnowledgeFile(rootId, path, basePath)
      // Checked before any state write, so a read left over from the previous
      // session cannot land in the one that replaced it.
      if (!current()) {
        return false
      }
      if (!fromRestore) {
        historyIntentRef.current = 'push'
        setLocationKnowledgeTarget(undefined)
      }
      setKnowledgeFile(opened)
      setKnowledgeFragment(fragment)
      if (standIn) setStandInOpen((held) => (held?.read === read ? { ...held, arrived: true } : held))
      // Reading is full-screen on a phone, matching how selecting a session
      // hands the view over to the conversation.
      const origin = document.activeElement
      if (!desktopLayout && keyboardSelection && drawerOwnsFocus(origin)) {
        knowledgeFocusRequest.current = { opening: true, origin }
      }
      setSidebarOpen(false)
      return true
    } catch (caught) {
      if (current()) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
      return false
    } finally {
      if (current()) {
        setKnowledgeLoading(false)
      }
      // A file that never arrives leaves Knowledge only standing in.
      if (standIn) setStandInOpen((held) => (held?.read === read && !held.arrived ? undefined : held))
    }
  }

  async function reloadKnowledgeFile(
    rootId: string,
    path: string,
    generation = knowledgeRequest.current,
  ): Promise<boolean> {
    const refresh = ++knowledgeFileRefreshRequest.current
    const ownerKey = knowledgePanelKey
    const current = () =>
      generation === knowledgeRequest.current &&
      refresh === knowledgeFileRefreshRequest.current &&
      knowledgeViewOwnerKey.current === ownerKey &&
      knowledgeFileStateRef.current?.path === path
    if (!current()) {
      return false
    }
    setError(undefined)
    try {
      const basePath = knowledgeBasePathFor(rootId)
      const refreshed = basePath === knowledgeRootPath
        ? await readKnowledgeFile(rootId, path)
        : await readKnowledgeFile(rootId, path, basePath)
      if (!current()) {
        return false
      }
      setKnowledgeFile(refreshed)
      return true
    } catch (caught) {
      if (current()) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
      return false
    }
  }

  async function selectRoot(
    rootId: string,
    fromRestore = false,
  ): Promise<KnowledgeFolders | undefined> {
    knowledgeHydrated.current = true
    if (!fromRestore) {
      if (
        knowledgeFileStateRef.current ||
        (locationKnowledgeTarget &&
          locationKnowledgeTarget.key === selectedKey)
      ) {
        historyIntentRef.current = 'push'
        setLocationKnowledgeTarget(undefined)
      }
      // Changing root invalidates the file being read as well as its folders,
      // or the old document would resolve its assets against the new root.
      cancelKnowledgeRestore()
      setKnowledgeLoading(false)
    }
    const generation = fromRestore
      ? knowledgeRequest.current
      : ++knowledgeRequest.current
    setActiveRootId(rootId)
    setKnowledgeFile(undefined)
    setKnowledgeFolders({})
    setKnowledgePath(knowledgeRootPath)
    // Reopening a root restores the branches that were open in it, bounded so
    // a very wide tree cannot fan out into unbounded requests.
    const basePath = knowledgeBasePathFor(rootId)
    const remembered = rememberedKnowledgeExpansion(rootId, basePath)
    setKnowledgeExpansion({
      scope: knowledgeExpansionKey(rootId, basePath),
      paths: remembered,
    })
    const opened = await loadKnowledgeFolder(
      rootId,
      knowledgeRootPath,
      generation,
    )
    const loaded: KnowledgeFolders = opened
      ? { [knowledgeRootPath]: { listing: opened, loading: false } }
      : {}
    for (const folder of remembered) {
      if (generation !== knowledgeRequest.current) {
        return undefined
      }
      const listing = await loadKnowledgeFolder(rootId, folder, generation)
      if (listing) loaded[folder] = { listing, loading: false }
    }
    return opened && generation === knowledgeRequest.current ? loaded : undefined
  }

  async function removeRoot(rootId: string) {
    await deleteKnowledgeRoot(rootId)
    markKnowledgeRootRemoved(rootId)
    setRoots((current) => current.filter((root) => root.id !== rootId))
    sessionKnowledgeRoot.refresh()
    if (rootId === activeRootId) {
      // As losing the root does, removing it ends a read from it.
      knowledgeRequest.current += 1
      setKnowledgeLoading(false)
      setActiveRootId(undefined)
      setKnowledgeFolders({})
      setKnowledgeExpansion({ paths: [] })
      setKnowledgePath(knowledgeRootPath)
      setKnowledgeFile(undefined)
    }
  }

  async function createRoot(
    computerId: string,
    path: string,
    expectedRevision?: number,
    bindingRootPath = knowledgeRootPath,
  ) {
    const owner = rootCreationOwner.current || { key: selectedKey, revision: expectedRevision }
    rootCreationOwner.current = owner
    const ownerKey = owner.key
    if (ownerKey !== selectedKey) {
      throw new Error('The selected session changed. Reopen the folder picker before adding a root.')
    }
    const saveRoot = selected ? sessionKnowledgeRoot.saveRoot : undefined
    const revision = expectedRevision ?? owner.revision
    if (saveRoot && revision === undefined) {
      sessionKnowledgeRoot.refresh()
      throw new Error(sessionKnowledgeRoot.error || 'Wait for this session\'s saved root to load before adding a folder.')
    }
    const lifetime = knowledgeComputerLifetimes.current.get(computerId) || 0
    const removalSequence = knowledgeRootRemovalSequence.current
    const root = await addKnowledgeRoot({ computerId, path })
    // Adding a root is a round trip, and the computer can be unpaired while
    // it is in flight. The hub drops the root in that case, so accepting this
    // answer would put back something that no longer exists.
    if (
      forgottenComputers.current.has(computerId) ||
      lifetime !== (knowledgeComputerLifetimes.current.get(computerId) || 0)
    ) {
      throw new Error('The computer pairing changed while adding this folder. Choose the computer again.')
    }
    if ((removedKnowledgeRoots.current.get(root.id) || 0) > removalSequence) {
      throw new Error('This Knowledge folder was removed while it was being added. Choose the folder again.')
    }
    // An explicit add has revalidated the folder in this pairing. Earlier
    // removals block stale observations, not a new deliberate add.
    removedKnowledgeRoots.current.delete(root.id)
    setRoots((current) =>
      current.some((entry) => entry.id === root.id)
        ? current
        : [root, ...current],
    )
    if (rootCreationOwner.current !== owner || ownerKey !== selectedKeyStateRef.current) {
      throw new Error('The folder was added to Knowledge, but its originating view changed before it could be linked.')
    }
    if (saveRoot) {
      try {
        await saveRoot(root.id, revision, bindingRootPath)
      } catch (caught) {
        if (
          caught instanceof SessionKnowledgeRequestError &&
          caught.binding &&
          rootCreationOwner.current === owner &&
          `${caught.binding.computerId}:${caught.binding.sessionId}` === ownerKey
        ) {
          owner.revision = caught.binding.revision
        }
        throw caught
      }
    } else await selectRoot(root.id)
    if (rootCreationOwner.current === owner) {
      rootCreationOwner.current = undefined
      setAddRootOpen(false)
      setAddRootInitialLocation(undefined)
    }
  }

  function fenceSessionSnapshot(
    listing: SessionListing,
    loaded: ComputerSummary[],
    startedAtSequence: number,
    generation: number,
    whole: boolean,
  ) {
    const stamps = listing.pairingGenerations && new Map(Object.entries(listing.pairingGenerations))
    const ambiguous = new Set<string>()
    const preserve = new Set<string>()
    if (stamps) {
      const records = new Map(loaded.map((computer) => [computer.id, computer.lifecycleGeneration]))
      const known = new Set(computersRef.current.map(({ id }) => id))
      for (const id of new Set([...records.keys(), ...stamps.keys()])) {
        if (records.get(id) === stamps.get(id)) continue
        ambiguous.add(id)
        if (known.has(id) || forgottenComputers.current.has(id)) preserve.add(id)
      }
      if (whole && ambiguous.size && !pairingSnapshotRetry.current) {
        // The generations are opaque: either request may have been first.
        // Retry once without applying rows or evicting an established owner.
        pairingSnapshotRetry.current = true
        queueMicrotask(() => {
          void authoritativeRefreshRef.current().catch(() => undefined).finally(() => {
            pairingSnapshotRetry.current = false
          })
        })
      }
    }
    for (const { id, lifecycleGeneration } of loaded) {
      if (isRetiredPairing(id, lifecycleGeneration)) ambiguous.add(id)
    }
    // On first load, keep the computer GET's generation as a baseline for
    // saved browser state, but don't apply the mismatched roster. If the
    // recheck confirms a new owner, normal retirement drops that saved state.
    const retired = whole ? applyComputerSnapshot(loaded, startedAtSequence, generation, preserve) : new Set<string>()
    // The computer and session requests can straddle a pairing swap. An
    // overtaken roster can still speak for unaffected computers, but cannot
    // contribute rows, lineage, or authority for a retired pairing.
    for (const [id, changedAt] of computerEventSequenceRef.current) {
      if (changedAt > startedAtSequence) retired.add(id)
    }
    // The winning snapshot may have been the first to learn this computer's
    // generation, so it did not record a retirement.
    for (const computer of loaded) {
      if (!ambiguous.has(computer.id) && pairingChanged(computer)) retired.add(computer.id)
    }
    if (stamps) {
      const current = new Map(computersRef.current.map((computer) => [computer.id, computer.lifecycleGeneration]))
      for (const id of [...listing.answeredComputerIds, ...listing.sessions.map(({ computerId }) => computerId)]) {
        if (!stamps.has(id) || stamps.get(id) !== current.get(id)) ambiguous.add(id)
      }
    }
    return { retired, ambiguous, accepts: (id: string) => !retired.has(id) && !ambiguous.has(id) }
  }

  function applyComputerSnapshot(
    loaded: ComputerSummary[],
    startedAtSequence: number,
    generation: number,
    preserve?: ReadonlySet<string>,
  ) {
    const forgotten = new Set<string>()
    if (generation <= computerRecordsSnapshotApplied.current) return forgotten
    computerRecordsSnapshotApplied.current = generation
    const changedAt = (id: string) => Math.max(
      computerEventSequenceRef.current.get(id) || 0,
      computerRecordSequenceRef.current.get(id) || 0,
    )
    const fenced = new Set(loaded.filter(({ id, lifecycleGeneration }) => isRetiredPairing(id, lifecycleGeneration)).map(({ id }) => id))
    const accepted = loaded.filter((computer) =>
      !preserve?.has(computer.id) && !fenced.has(computer.id) && changedAt(computer.id) <= startedAtSequence,
    )
    const replaced = new Set(accepted.filter(pairingChanged).map(({ id }) => id))
    for (const id of replaced) {
      forgotten.add(id)
      rememberRetiredPairing(id)
      forgetComputerKnowledge(id)
    }
    const listedIds = new Set(loaded.map((computer) => computer.id))
    const knownIds = new Set([
      ...computersRef.current.map((computer) => computer.id),
      ...rootsRef.current.map((root) => root.computerId),
      ...sessionsRef.current.map((session) => session.computerId),
    ])
    for (const id of knownIds) {
      if (
        !preserve?.has(id) &&
        !listedIds.has(id) &&
        changedAt(id) <= startedAtSequence
      ) {
        forgotten.add(id)
        rememberRetiredPairing(id)
        if (!forgottenComputers.current.has(id)) forgetComputerKnowledge(id)
      }
    }
    let reconciled = accepted
    for (const computer of computersRef.current) {
      if (!replaced.has(computer.id) && (preserve?.has(computer.id) || fenced.has(computer.id) || changedAt(computer.id) > startedAtSequence)) {
        reconciled = upsertComputer(reconciled, computer)
      }
    }
    computersRef.current = reconciled
    setComputers(reconciled)
    discardUnpairedComputers(forgotten)
    for (const computer of accepted) {
      forgottenComputers.current.delete(computer.id)
      liftUnpairedTombstones(computer.id)
    }
    if (replaced.size) {
      // The concurrent roster could have come from either pairing. Read it
      // again now that the new generation owns the browser's computer state.
      queueMicrotask(() => { void authoritativeRefreshRef.current().catch(() => undefined) })
    }
    return forgotten
  }

  /**
   * Everything this browser holds for a computer that is no longer paired.
   *
   * Reached from the socket event and from the button that does the removing,
   * because only one of those two arrives when the hub is the one being asked.
   * Pending work is invalidated as well: a listing or a newly created root
   * still on its way would otherwise land afterwards and put the computer's
   * knowledge back.
   */
  function forgetComputerKnowledge(computerId: string) {
    sessionKnowledgeRootRef.current.forgetComputer(computerId)
    setResourcesView((current) => current?.computerId === computerId ? undefined : current)
    forgottenComputers.current.add(computerId)
    knowledgeComputerLifetimes.current.set(
      computerId,
      (knowledgeComputerLifetimes.current.get(computerId) || 0) + 1,
    )
    const orphaned = new Set(
      rootsRef.current
        .filter((root) => root.computerId === computerId)
        .map((root) => root.id),
    )
    for (const id of orphaned) markKnowledgeRootRemoved(id)
    setRoots((current) =>
      current.filter((root) => root.computerId !== computerId),
    )
    if (activeRootIdRef.current && orphaned.has(activeRootIdRef.current)) {
      knowledgeRequest.current += 1
      setKnowledgeLoading(false)
      setActiveRootId(undefined)
      setKnowledgeFolders({})
      setKnowledgeExpansion({ paths: [] })
      setKnowledgePath(knowledgeRootPath)
      setKnowledgeFile(undefined)
    }
  }

  /** Opens a session the manager linked to; false when it is not listed. */
  function openManagedSession(target: ManagerSessionRef): boolean {
    // A computer's name is accepted too, as a reply may name it instead.
    const wanted = target.computerId.toLowerCase()
    const session = sessionsRef.current.find(
      (candidate) => candidate.id === target.sessionId &&
        (candidate.computerId === target.computerId || candidate.computerName.toLowerCase() === wanted),
    )
    if (!session) {
      setError('That session is no longer open.')
      return false
    }
    selectSession(session)
    return true
  }

  /** Shows a session; `opened` says the reader asked for it, not the app. */
  function selectSession(session: ManagedSession, opened = true) {
    readLaterRequestRef.current = undefined
    stayInSessionListRef.current = false
    setReadLaterReveal(undefined)
    const key = sessionKey(session)
    const alreadyChosen = key === selectedKeyStateRef.current
    historyIntentRef.current = opened && !alreadyChosen ? 'replace' : 'push'
    if (opened && !alreadyChosen) {
      const history = readerHistory.current
      history.steps.push({ computer: session.computerId, session: session.id })
      setReaderHistoryRevision(++history.revision)
    }
    setLocationKnowledgeTarget(undefined)
    if (key === selectedKey) {
      // Reopening the rendered session reads it even if another choice has not painted yet.
      unreadHoldRef.current = undefined
      requestReadRef.current(key)
    }
    selectedKeyStateRef.current = key
    setSelectedKey(key)
    if (opened) {
      rememberOpenedSession(key)
    }
    setSidebarOpen(false)
    setError(undefined)
  }

  // The header's Fork session…, its Try again, and a v2 row's Fork all open
  // the one dialog, for whichever session they belong to.
  function requestSessionFork(parent: ManagedSession) {
    const computer = computersRef.current.find(({ id }) => id === parent.computerId)
    if (computer) setForkRequest({ parent, computer })
  }

  function closeForkSession() {
    setForkRequest(undefined)
  }

  // Fork state belongs to one pairing of the parent's computer, so after a
  // computer is paired again, even under the same IDs, nothing old shows.
  function forkKey(session: Pick<ManagedSession, 'computerId' | 'id'>,
    generation = computers.find(({ id }) => id === session.computerId)?.lifecycleGeneration) {
    return `${sessionKey(session)}\n${generation ?? ''}`
  }

  function setForking(key: string, forking: boolean) {
    if (forking) forkingSessionsRef.current.add(key)
    else forkingSessionsRef.current.delete(key)
    setForkingSessions(new Set(forkingSessionsRef.current))
  }

  function setForkOutcome(key: string, outcome?: ForkOutcome) {
    setForkOutcomes((current) => {
      if (outcome) return { ...current, [key]: outcome }
      if (!(key in current)) return current
      const { [key]: _gone, ...rest } = current
      return rest
    })
  }

  // When the control that had focus is gone, as after Dismiss, focus goes to
  // the message box; on a phone, where that opens the keyboard, to the
  // session's actions instead.
  function settleForkFocus(key: string, moving = false) {
    window.requestAnimationFrame(() => {
      const active = document.activeElement
      if (!moving && active && active !== document.body && active.isConnected) return
      // A question or permission card takes the composer's place.
      const waiting = selectedRef.current?.pendingUserInput || selectedRef.current?.pendingPermission
      if (desktopLayout && !waiting && focusComposer(key)) return
      focusSessionActions()
    })
  }

  // Whether the computer is still paired as it was when a fork began.
  const samePairing = useCallback((computerId: string, generation?: string) =>
    computersRef.current.some((current) => current.id === computerId && current.lifecycleGeneration === generation), [])

  // Said once no dialog makes the live region inert, checked again as it is
  // said: a dialog that opens meanwhile holds it until that dialog closes,
  // and a computer paired again meanwhile drops it.
  const pendingForkAnnouncements = useRef<{ message: string, computerId: string, generation?: string }[]>([])
  const publishForkAnnouncements = useCallback(() => {
    if (innermostDialogFrame() !== undefined || !pendingForkAnnouncements.current.length) return
    setForkAnnouncement('')
    window.setTimeout(() => {
      if (innermostDialogFrame() !== undefined || !pendingForkAnnouncements.current.length) return
      const current = pendingForkAnnouncements.current.filter(({ computerId, generation }) => samePairing(computerId, generation))
      pendingForkAnnouncements.current = []
      if (current.length) setForkAnnouncement(current.map(({ message }) => message).join(' '))
    }, 100)
  }, [samePairing])
  function announceForkOutcome(message: string, computerId: string, generation?: string) {
    pendingForkAnnouncements.current.push({ message, computerId, generation })
    publishForkAnnouncements()
  }
  useEffect(() => {
    if (!modalOpen) publishForkAnnouncements()
  }, [modalOpen, publishForkAnnouncements])

  function dismissForkOutcome(session: ManagedSession) {
    setForkOutcome(forkKey(session))
    settleForkFocus(sessionKey(session))
  }

  // The strip records the fork, so its child may not be listed yet, or may
  // have been closed or archived since; the strip records that too, and Open
  // works once the list shows the child as open.
  function openForkedSession(parent: ManagedSession, child: NonNullable<ForkOutcome['child']>) {
    const childKey = sessionKey(child)
    const listedComputers = new Set(computersRef.current.map(({ id }) => id))
    const current = sessionsRef.current.find((session) =>
      sessionKey(session) === childKey && listsAsOpen(session, listedComputers))
    if (!current) {
      const message = `Forked as ${child.title}. It wasn’t in the list when you pressed Open.`
      setForkOutcome(forkKey(parent), { message, child })
      const computer = computersRef.current.find(({ id }) => id === parent.computerId)
      if (computer) announceForkOutcome(message, computer.id, computer.lifecycleGeneration)
      return
    }
    setForkOutcome(forkKey(parent))
    selectSession(current)
    settleForkFocus(childKey, true)
  }

  function submitSessionFork(input: ForkSessionInput) {
    if (!forkRequest) return
    const { parent, computer } = forkRequest
    const key = forkKey(parent, computer.lifecycleGeneration)
    if (forkingSessionsRef.current.has(key)) throw new Error('A fork of this session is still starting.')
    const isCurrentComputer = () => computersRef.current.some((current) =>
      current.id === computer.id && current.lifecycleGeneration === computer.lifecycleGeneration &&
      current.registrationId === computer.registrationId)
    if (!isCurrentComputer()) throw new Error('The parent’s computer changed. Reopen the session before forking.')
    setForking(key, true)
    setForkOutcome(key)
    setForkRequest(undefined)
    // Try again's button, the dialog's opener, gives way to "Forking this session…".
    settleForkFocus(sessionKey(parent))
    void (async () => {
      let outcome: ForkOutcome
      let announcement: string
      try {
        const child = await forkSession(computer.id, parent.id, input, computer.lifecycleGeneration)
        if (!isCurrentComputer()) throw new Error('The computer changed during the fork.')
        // The reply doesn't list the child; the hub's own event does.
        outcome = { message: `Forked as ${child.title}.`, child: { computerId: child.computerId, id: child.id, title: child.title } }
        announcement = `Forked ${parent.title} as ${child.title}.`
      } catch (error) {
        // The server answers a fork only once it is made or wholly undone, so a
        // refusal is definite; without an answer, it may still be finishing. A
        // refusal the hub can't vouch for, as when pairing changed mid-fork, is
        // shown with its reason but not as final. An expired sign-in is refused
        // by the gateway before the hub sees the fork, so it is definite too.
        const status = error instanceof SubmissionError ? error.statusCode : undefined
        const refusal = status !== undefined && ((status >= 400 && status < 500 && status !== 408) || status === 501)
        const reason = error instanceof Error ? error.message.replace(/(?<![.!?])$/, '.') : 'The fork failed.'
        const signInExpired = error instanceof HubSignInExpiredError
        if (signInExpired || (refusal && !(error as SubmissionError).uncertainDelivery)) {
          outcome = { message: `Couldn’t fork: ${reason}`, retry: true }
          // The sign-in notice gives the reason while it shows; an answer to a
          // newer request can have cleared it.
          announcement = signInExpired && hubSignInExpired()
            ? `Couldn’t fork ${parent.title}.`
            : `Couldn’t fork ${parent.title}: ${reason}`
        } else {
          outcome = { message: refusal
            ? `Couldn’t confirm the fork: ${reason} Check the session list before trying again.`
            : 'Couldn’t confirm the fork. Check the session list before trying again.' }
          announcement = `${parent.title}: ${outcome.message}`
        }
      } finally {
        setForking(key, false)
      }
      // An answer for a pairing since removed has nowhere to go.
      if (!samePairing(computer.id, computer.lifecycleGeneration)) return
      setForkOutcome(key, outcome)
      announceForkOutcome(announcement, computer.id, computer.lifecycleGeneration)
    })()
  }

  function updateSideThread(key: string, change: (thread: SideThread) => SideThread) {
    setSideQuestions((current) => ({
      ...current,
      [key]: change(current[key] || { open: false, draft: '', entries: [] }),
    }))
  }

  async function askSideQuestion(session: ManagedSession, question: string) {
    const key = sessionKey(session)
    const id = `side-question-${++sideQuestionIdRef.current}`
    // Every answer comes from a fresh fork that knows nothing of this thread,
    // so a follow-up takes the earlier answers with it.
    const earlier = (sideQuestions[key]?.entries || [])
      .filter((entry) => entry.status === 'answered' && entry.answer?.trim())
      .slice(-SIDE_QUESTION_EARLIER_LIMIT)
      .map((entry) => ({
        question: entry.question,
        answer: entry.answer!.trim().slice(0, SIDE_QUESTION_EARLIER_ANSWER_MAX_LENGTH),
      }))
    const settle = (change: Partial<SideQuestionEntry>) =>
      setSideQuestions((current) => current[key]
        ? {
            ...current,
            [key]: {
              ...current[key],
              entries: current[key].entries.map((entry) =>
                entry.id === id ? { ...entry, ...change } : entry),
            },
          }
        : current)
    updateSideThread(key, (thread) => ({
      ...thread,
      entries: [...thread.entries, { id, question, status: 'pending' }],
    }))
    try {
      const { answer, contextTrimmed } = await askSession(session.computerId, session.id, question, earlier)
      settle({ status: 'answered', answer, ...(contextTrimmed ? { contextTrimmed } : {}) })
    } catch (caught) {
      settle({
        status: 'failed',
        error: caught instanceof Error ? caught.message : String(caught),
      })
    }
  }

  /**
   * Turns the message bar to side questions for the selected session, asking
   * `question` straight away when it can be asked.
   */
  function openSideQuestion(question = '') {
    if (!selected || !selectedSupportsSideQuestions) return
    const key = sessionKey(selected)
    const canAsk = Boolean(question) && selectedComputerOnline && !sideQuestionPending
    // One that cannot be asked yet waits in the bar rather than being dropped
    // with the message text it came from.
    updateSideThread(key, (thread) => ({
      ...thread,
      open: true,
      draft: question && !canAsk ? question : thread.draft,
    }))
    if (canAsk) void askSideQuestion(selected, question)
    window.requestAnimationFrame(() => composerRef.current?.focus({ preventScroll: true }))
  }

  /** Returns the message bar to the session; the thread and its draft stay. */
  function closeSideQuestion() {
    if (!selected) return
    updateSideThread(sessionKey(selected), (thread) => ({ ...thread, open: false }))
    window.requestAnimationFrame(() => composerRef.current?.focus({ preventScroll: true }))
  }

  function submitSideQuestion() {
    if (!selected || !askingAside || !selectedSideThread) return
    const typed = selectedSideThread.draft.trim()
    const question = (sideQuestionCommand(typed)?.question ?? typed).trim()
    if (!question || sideQuestionPending || !selectedComputerOnline) return
    updateSideThread(sessionKey(selected), (thread) => ({ ...thread, draft: '' }))
    void askSideQuestion(selected, question)
  }

  function sideQuestionKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      closeSideQuestion()
      return
    }
    if (event.key !== 'Enter') return
    // As for messages: Return asks on a desktop and adds a line on a phone,
    // where the Ask button sends; Ctrl/Cmd+Enter asks on either.
    if (event.ctrlKey || event.metaKey || (!event.shiftKey && !phoneEnterCreatesNewline())) {
      event.preventDefault()
      submitSideQuestion()
    }
  }

  function openSessionResources(tab: SessionResourceTab, filter = '') {
    if (!selected || !stillListed(selected)) {
      setError('Choose an available session before inspecting its resources.')
      return
    }
    setResourcesView({
      id: ++resourcesViewId.current,
      ownerKey: sessionKey(selected),
      signature: sessionResourceOwner(selected),
      computerId: selected.computerId,
      provider: selected.provider || 'copilot',
      lifetime: knowledgeComputerLifetimes.current.get(selected.computerId) || 0,
      registrationId: computers.find((computer) => computer.id === selected.computerId)?.registrationId,
      tab,
      filter,
    })
  }

  function openBackgroundTasks() {
    if (!selected || !selectedSupportsBackgroundTasks) {
      return
    }
    setBackgroundTasksOpen(true)
    refreshBackgroundTasks(selected)
  }

  function refreshBackgroundTasks(session: ManagedSession) {
    setBackgroundTasksError(undefined)
    // The read says its own failure, and still runs a refresh queued behind it.
    void loadBackgroundTasks(session, true, true, true).catch(() => undefined)
  }

  // Reaching the panel from the sidebar count keeps it available by touch,
  // where a keyboard shortcut is not, and without depending on what the status
  // line happens to be configured to show.
  function openTasksForSession(session: ManagedSession) {
    selectSession(session)
    setBackgroundTasksOpen(true)
    refreshBackgroundTasks(session)
  }

  /**
   * Puts a request that the agent stop a task into the session's draft, for
   * the user to send. It is for tasks the app has no handle to stop itself,
   * so it adds to whatever is already being written rather than replacing it.
   */
  function askToStopBackgroundTask(task: BackgroundTask) {
    if (!selected) {
      return
    }
    const targetKey = sessionKey(selected)
    appendComposerForKey(targetKey, backgroundTaskStopRequest(task))
    setBackgroundTasksOpen(false)
    window.requestAnimationFrame(() => focusComposer(targetKey))
  }

  async function cancelSelectedBackgroundTask(taskId: string) {
    if (!selected || cancellingBackgroundTask) {
      return
    }
    const task = selectedBackgroundTasks?.tasks.find(
      (candidate) => candidate.id === taskId,
    )
    if (
      !task?.canCancel ||
      !window.confirm(
        `Stop "${task.description}"?\n\nAny in-progress work from this task may be lost.`,
      )
    ) {
      return
    }
    const target = selected
    const ownerKey = sessionKey(target)
    setCancellingBackgroundTask({ ownerKey, taskId })
    setBackgroundTasksError(undefined)
    const startedAtSequence = eventSequenceRef.current
    try {
      const snapshot = await cancelBackgroundTask(
        target.computerId,
        target.id,
        taskId,
      )
      if (snapshot) {
        applyBackgroundTaskSnapshot(target, snapshot, startedAtSequence)
      }
    } catch (caught) {
      backgroundTasksFailed(caught, ownerKey)
    } finally {
      setCancellingBackgroundTask((current) =>
        current?.ownerKey === ownerKey && current.taskId === taskId
          ? undefined
          : current,
      )
    }
  }

  function sidebarTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1 || (v2Phone && !sidebarOpen)) {
      sidebarGestureRef.current = undefined
      return
    }
    const touch = event.touches[0]
    if (!sidebarOpen) {
      const target = event.target
      const horizontalScroller =
        target instanceof Element &&
        target.closest(
          'pre, table, .web-statusline, .queued-prompts__list, .command-menu, .mermaid-viewer__canvas, [aria-modal="true"]',
        )
      const ios =
        /iPad|iPhone|iPod/.test(navigator.userAgent) && !installedAsApp()
      if (horizontalScroller || ios) {
        sidebarGestureRef.current = undefined
        return
      }
    }
    sidebarGestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startedAt: Date.now(),
      action: sidebarOpen ? 'close' : 'open',
    }
  }

  function sidebarTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
    const gesture = sidebarGestureRef.current
    sidebarGestureRef.current = undefined
    const touch = event.changedTouches[0]
    if (!gesture || !touch || Date.now() - gesture.startedAt > 750) {
      return
    }
    const horizontal = touch.clientX - gesture.startX
    const vertical = Math.abs(touch.clientY - gesture.startY)
    if (vertical > 60 || Math.abs(horizontal) < 72) {
      return
    }
    if (gesture.action === 'open' && horizontal > 0 && !v2Phone) {
      openSidebar(knowledgeMode === 'hidden' ? 'sessions' : 'knowledge')
    } else if (gesture.action === 'close' && horizontal < 0) {
      dismissSidebar()
    }
  }

  function openNewSession() {
    newSessionOpenRef.current = true
    setNewSessionOpen(true)
  }

  function closeNewSession() {
    newSessionOpenRef.current = false
    setNewSessionOpen(false)
  }

  /** Opens a session that is still starting as the main view. */
  function openPendingSession(id: string) {
    // Never written to the address: until it exists there is nothing to link
    // to, and the address goes on naming what Back returns to.
    setLocationKnowledgeTarget(undefined)
    selectedKeyStateRef.current = id
    setSelectedKey(id)
    setSidebarView('sessions')
    setSidebarOpen(false)
    setError(undefined)
    // Drawn by the next frame, ready to be written to.
    window.requestAnimationFrame(() => focusComposer(id))
  }

  function selectPendingCreation(id: string) {
    const start = pendingSessionCreationsRef.current.find((entry) => entry.id === id)
    if (!start) return
    openPendingSession(id)
  }

  /**
   * Starts a session and opens it at once, before it exists. What is written
   * there is its draft and what is sent is held for it; both are the
   * session's once it exists, wherever the reader has gone by then.
   */
  function startSessionCreation(
    creation: Omit<PendingSessionCreation, 'id' | 'before' | 'failure'> & { lifecycleGeneration?: string },
    request: SessionStartRequest,
    started?: (session: ManagedSession) => void,
  ) {
    const id = `${pendingSessionPrefix}${pendingSessionPage}-${++pendingSessionCreationIdRef.current}`
    const computer = computersRef.current.find((entry) => entry.id === creation.computerId)
    // Only a computer that keeps launch identities is sent one; any other refuses it.
    const launchId = computerProviders(computer).find((entry) => entry.id === creation.provider)
      ?.supportsLaunchIdentity === true ? newLaunchId() : undefined
    sessionStartRequests.current.set(id, {
      pairing: {
        computerId: creation.computerId,
        lifecycleGeneration: creation.lifecycleGeneration,
        intakeSequence: eventSequenceRef.current,
      },
      request,
      launchId,
      started,
      previousKey: selectedKeyStateRef.current,
      inFlight: false,
    })
    const computerName = computer?.name ?? creation.computerId
    setPendingSessionCreations((current) => [
      ...current,
      { ...creation, id, computerName, startedAt: Date.now() },
    ])
    setSessionCreationError(undefined)
    closeNewSession()
    openPendingSession(id)
    void sendSessionCreation(id)
  }

  async function sendSessionCreation(id: string) {
    const entry = sessionStartRequests.current.get(id)
    if (!entry || entry.inFlight || entry.retired) return
    entry.inFlight = true
    const { computerId, lifecycleGeneration } = entry.pairing
    const turn =
      sessionCreationQueues.current.get(computerId) ?? Promise.resolve()
    let finish = () => {}
    const finished = new Promise<void>((resolve) => {
      finish = resolve
    })
    const queued = turn.then(() => finished)
    sessionCreationQueues.current.set(computerId, queued)
    void queued.then(() => {
      if (sessionCreationQueues.current.get(computerId) === queued) {
        sessionCreationQueues.current.delete(computerId)
      }
    })
    const assertPairingCurrent = () => {
      if (entry.retired || sessionStartRequests.current.get(id) !== entry || !isCurrentPairing(entry.pairing)) {
        throw new Error(retiredPairingMessage)
      }
    }
    try {
      await turn
      assertPairingCurrent()
      const session = await entry.request({
        launchId: entry.launchId, expectedLifecycleGeneration: lifecycleGeneration, assertPairingCurrent,
      })
      assertPairingCurrent()
      if (session.computerId !== computerId) throw new Error('The session did not start on the requested computer.')
      sessionCreated(id, session)
      entry.started?.(session)
    } catch (caught) {
      if (sessionStartRequests.current.get(id) !== entry || entry.retired) return
      if (!isCurrentPairing(entry.pairing)) retireSessionCreation(id)
      else sessionCreationFailed(id, caught instanceof Error ? caught.message : String(caught))
    } finally {
      entry.inFlight = false
      finish()
    }
  }

  function sessionCreated(id: string, session: ManagedSession) {
    const key = sessionKey(session)
    sessionStartRequests.current.delete(id)
    setPendingSessionCreations((current) =>
      current.filter((pending) => pending.id !== id),
    )
    sessionsRef.current = upsertSession(sessionsRef.current, session)
    setSessions((current) => upsertSession(current, session))
    // Anything still addressed to it, such as a keystroke handled before the
    // next render, reaches the session it became.
    replacedInto.current.set(id, key)
    // Its draft and held messages go with it, and the held ones then go out.
    migrateSessionState(id, key)
    // It becomes the view it had. Opened elsewhere meanwhile, the reader stays.
    if (selectedKeyStateRef.current === id) {
      historyIntentRef.current = 'push'
      selectedKeyStateRef.current = key
      setSelectedKey(key)
      rememberOpenedSession(key)
    }
  }

  function sessionCreationFailed(id: string, message: string, pairingRetired = false) {
    setPendingSessionCreations((current) =>
      current.map((pending) =>
        pending.id === id ? { ...pending, failure: message, pairingRetired } : pending,
      ),
    )
    setSessionCreationError({ id, message })
  }

  function retireSessionCreation(id: string) {
    const entry = sessionStartRequests.current.get(id)
    if (!entry || entry.retired) return
    entry.retired = true
    entry.inFlight = false
    updateHeldQueues((current) =>
      current[id] ? { ...current, [id]: { ...current[id], parked: true } } : current)
    sessionCreationFailed(id, retiredPairingMessage, true)
  }

  /** Sends the same request again, with what is written and held for it kept. */
  function retrySessionCreation(id: string) {
    const entry = sessionStartRequests.current.get(id)
    if (!entry || entry.inFlight || entry.retired) return
    setPendingSessionCreations((current) =>
      current.map((pending) =>
        pending.id === id
          ? { ...pending, failure: undefined, startedAt: Date.now() }
          : pending,
      ),
    )
    clearSessionCreationError(id)
    void sendSessionCreation(id)
  }

  /** Gives up on a session that did not start, with everything written for it. */
  function discardSessionCreation(id: string) {
    const entry = sessionStartRequests.current.get(id)
    if (!entry || entry.inFlight) return
    sessionStartRequests.current.delete(id)
    setPendingSessionCreations((current) =>
      current.filter((pending) => pending.id !== id),
    )
    updateHeldQueues((current) => dropHeldQueue(current, id))
    updateComposerDrafts([id], (current) => {
      if (!(id in current)) return current
      const { [id]: _discarded, ...remaining } = current
      return remaining
    })
    forgetKnowledgeSession(id)
    clearSessionCreationError(id)
    if (selectedKeyStateRef.current !== id) return
    // What was open before it, or what that has become since.
    const previous = entry.previousKey && followReplacementsRef.current(entry.previousKey)
    const back = previous && previous !== id && (
      sessionsRef.current.some((session) => sessionKey(session) === previous) ||
      pendingSessionCreationsRef.current.some((pending) => pending.id === previous)
    )
      ? previous
      : fallbackSessionKey(sessionsRef.current, closingSessionsRef.current)
    if (back && isPendingSessionKey(back)) {
      openPendingSession(back)
      return
    }
    selectedKeyStateRef.current = back
    setSelectedKey(back)
  }

  /** A session opened again, from Open previous or Recently closed, and shown. */
  function sessionReopened(session: ManagedSession) {
    setSessions((current) => upsertSession(current, session))
    historyIntentRef.current = 'push'
    setLocationKnowledgeTarget(undefined)
    setSelectedKey(sessionKey(session))
    rememberOpenedSession(sessionKey(session))
    closeNewSession()
    setSidebarOpen(false)
  }

  function updateHeldQueues(update: (current: HeldQueues) => HeldQueues) {
    const next = update(heldQueuesRef.current)
    if (next === heldQueuesRef.current) return
    heldQueuesRef.current = next
    setHeldQueues(next)
  }

  /**
   * Why a message cannot wait for its session, if it cannot: the app answers
   * these itself, about the session on screen, so later they would act on
   * whatever is open then.
   */
  function heldMessageRefusal(content: string, starting: boolean): string | undefined {
    const trimmed = content.trim()
    if (!trimmed.startsWith('/')) return undefined
    const typed = trimmed.slice(1).split(/\s+/, 1)[0].toLowerCase()
    if (!typed) return undefined
    // Known by its name, shortcut or alias, as the send itself knows it.
    const name = webCommands.find((candidate) =>
      candidate.name.toLowerCase() === typed ||
      slashShortcut(candidate.name) === typed ||
      candidate.aliases?.some((alias) => alias.toLowerCase() === typed))?.name ?? typed
    const local = Boolean(
      sessionResourceCommand(content) ||
      sideQuestionCommand(content) ||
      oracleCommand(content),
    ) ||
      ['statusline', 'clear', 'restart'].includes(name) ||
      (name === 'cwd' && !trimmed.slice(typed.length + 1).trim())
    if (!local) return undefined
    return starting
      ? `Wait for the session to start before using /${typed}.`
      : `Wait for the held messages to be sent before using /${typed}.`
  }

  /** Holds what the composer has for a session that cannot take it yet. */
  function holdComposerMessage(key: string, enqueue: boolean) {
    const draft = composerDraftsRef.current[key]
    const history = composerHistoryRef.current[key]
    const preview = history && history.index < history.messages.length
      ? history
      : undefined
    const text = draft?.text ?? ''
    if (!text.trim()) return
    const pending = sessionStartRequests.current.get(key)
    const session = pending ? undefined : sessionsRef.current.find((entry) => sessionKey(entry) === key)
    const computer = session && computersRef.current.find(({ id }) => id === session.computerId)
    const pairing = pending?.pairing ?? (computer && {
      computerId: computer.id, lifecycleGeneration: computer.lifecycleGeneration, intakeSequence: eventSequenceRef.current,
    })
    if (!pairing || pending?.retired || !isCurrentPairing(pairing)) {
      setError(retiredPairingMessage)
      return
    }
    const pastes = activeComposerPastes(text, draft?.pastes || [])
    const refusal = heldMessageRefusal(
      expandComposerPastes(text, pastes),
      isPendingSessionKey(key),
    )
    if (refusal) {
      setError(refusal)
      return
    }
    retireAttachments(attachmentsInContent(key, text))
    const message: HeldMessage = { id: newCollapsedPasteKey(), text, pastes, enqueue, pairing }
    updateHeldQueues((current) => holdMessage(current, key, message))
    updateComposerDrafts([key], (current) =>
      writeComposerContent(
        current,
        key,
        preview
          ? { text: preview.draft, pastes: preview.draftPastes }
          : { text: '', pastes: [] },
      ),
    )
    setError(undefined)
    focusComposer(key)
  }

  /** Takes a held message back into the composer; holding it again returns it to its place. */
  function editHeldMessage(key: string, id: string) {
    const history = composerHistoryRef.current[key]
    const unsent = history ? history.draft : composerDraftsRef.current[key]?.text ?? ''
    if (unsent.trim()) {
      setError(
        'There is already something written here. Send it or clear it before editing a held message.',
      )
      return
    }
    const { queues, message } = takeHeldMessage(heldQueuesRef.current, key, id)
    if (!message) return
    updateHeldQueues(() => queues)
    updateComposerDrafts([key], (current) =>
      writeComposerContent(current, key, { text: message.text, pastes: message.pastes }),
    )
    setError(undefined)
    focusComposer(key)
  }

  // Held messages go to their session one at a time, in order, through the
  // same send as the composer's: one at the head that the session refuses
  // stays there, with those behind it, until it is tried again.
  const heldDeliveryRef = useRef<{ key: string; message: HeldMessage } | undefined>(undefined)
  const [heldDeliveryTurn, setHeldDeliveryTurn] = useState(0)
  const submitMessageRef = useRef(submitMessage)
  useEffect(() => {
    submitMessageRef.current = submitMessage
  })
  // A message taken back to be edited keeps its place, and those after it
  // wait, until it is held again or its text is cleared from the message bar.
  useEffect(() => {
    for (const [key, queue] of Object.entries(heldQueues)) {
      if (queue.returnBefore && !composerDrafts[key]?.text.trim()) {
        updateHeldQueues((current) => forgetHeldPlace(current, key))
      }
    }
  }, [composerDrafts, heldQueues])
  useEffect(() => {
    if (heldDeliveryRef.current || loading) return
    // What is held now, not as of the last render: one may have just been taken back.
    for (const [key, queue] of Object.entries(heldQueuesRef.current)) {
      if (isPendingSessionKey(key)) continue
      if (removedSessions.current.has(key)) {
        updateHeldQueues((current) => dropHeldQueue(current, key))
        return
      }
      const message = nextHeldMessage(queue)
      const session = message
        ? sessionsRef.current.find((entry) => sessionKey(entry) === key)
        : undefined
      // Never beside another send to the same session; it goes once that settles.
      if (!message || !session) continue
      if (message.pairing.computerId !== session.computerId || !isCurrentPairing(message.pairing)) {
        updateHeldQueues((current) => dropHeldQueue(current, key))
        return
      }
      if (submissionInFlight(key)) continue
      const delivery = { key, message }
      heldDeliveryRef.current = delivery
      updateHeldQueues((current) => beginHeldDelivery(current, key, message.id))
      // Only the first goes as it was sent. Later ones, and any to a session
      // already busy, wait behind the turn it started rather than steering it.
      const busy = session.status === 'running' || session.status === 'waiting'
      void submitMessageRef.current(message.enqueue || queue.delivered > 0 || busy, { session, message })
        .then(
          (outcome): HeldDeliveryOutcome =>
            outcome ?? { accepted: false, message: 'This message was not sent.', uncertain: false },
          (caught: unknown): HeldDeliveryOutcome => ({
            accepted: false,
            message: caught instanceof Error ? caught.message : String(caught),
            uncertain: true,
          }),
        )
        .then((outcome) => {
          if (!isCurrentPairing(message.pairing)) return
          const liveKey = followReplacementsRef.current(key)
          updateHeldQueues((current) => settleHeldDelivery(current, liveKey, message.id, outcome))
        })
        .finally(() => {
          if (heldDeliveryRef.current !== delivery) return
          heldDeliveryRef.current = undefined
          setHeldDeliveryTurn((turn) => turn + 1)
        })
      return
    }
  }, [computers, heldQueues, heldDeliveryTurn, loading, sending, sessions])

  async function submitMessage(
    enqueue = false,
    // A held message, sent to its session wherever the reader is by then.
    held?: HeldSubmission,
  ): Promise<HeldDeliveryOutcome | undefined> {
    if (!held && dictationHere) {
      sendAfterDictation(enqueue ? 'queue' : 'send')
      return undefined
    }
    const composeKey = selectedKey && followReplacementsRef.current(selectedKey)
    if (!held && composeKey && awaitsFile(composeKey)) return undefined
    if (
      !held &&
      composeKey &&
      !editingQueuedPromptId &&
      (isPendingSessionKey(composeKey) || holdsMessages(heldQueuesRef.current, composeKey))
    ) {
      // It cannot take it yet, or has to take what was held for it first.
      holdComposerMessage(composeKey, enqueue)
      return undefined
    }
    const target = held?.session ?? selected
    const displayContent = held ? held.message.text : composer
    const trimmedDisplay = displayContent.trim()
    if (
      !target ||
      !trimmedDisplay ||
      (!held && (sending || transcribing || uploadingFile))
    ) {
      return undefined
    }
    const targetKey = sessionKey(target)
    const heldPairingIsCurrent = () => !held || (
      held.message.pairing.computerId === target.computerId && isCurrentPairing(held.message.pairing)
    )
    if (!heldPairingIsCurrent()) return
    const viewing = Boolean(
      selectedRef.current && sessionKey(selectedRef.current) === targetKey,
    )
    // Sending is asking to see what happens next. A reader who had scrolled
    // back to read something older stayed there, so the message they just sent
    // and the status that follows it -- queued, sent to the terminal, the
    // reply arriving -- all happened somewhere off screen.
    if (!held || viewing) followLatest()
    const submittedRecoveryToken = held
      ? undefined
      : restoredDraftStamps.current[targetKey]
    const history = held ? undefined : composerHistoryRef.current[targetKey]
    const preview = history && history.index < history.messages.length
      ? history
      : undefined
    const consumeLocalCommand = () => {
      if (!preview) {
        setComposer('')
      } else {
        const liveKey = followReplacementsRef.current(targetKey)
        updateComposerDrafts([liveKey], (current) =>
          writeComposerContent(current, liveKey, {
            text: preview.draft,
            pastes: preview.draftPastes,
          }),
        )
      }
      retireAttachments(submittedAttachments)
    }
    const submittedPastes = activeComposerPastes(
      displayContent,
      held ? held.message.pastes : composerDrafts[targetKey]?.pastes || [],
    )
    const content = expandComposerPastes(displayContent, submittedPastes)
    const submittedAttachments = held
      ? []
      : attachmentsInContent(targetKey, displayContent)
    if (!held && editingQueuedPromptId) {
      if (enqueue || selectedProviderCapability?.supportsQueuedPromptDispatch !== true) {
        await saveQueuedPromptEdit()
      } else {
        await sendQueuedPromptEdit()
      }
      return undefined
    }
    if (held) {
      // Refused when it was held; a session must never be the one to answer it.
      const refusal = heldMessageRefusal(content, false)
      if (refusal) return { accepted: false, message: refusal, uncertain: false }
    }
    // Sending clears the composer before the request is answered, so a failure
    // that arrives during it must not be put back on top of what was just
    // sent. The mark is set after draft admission and cleared once the request
    // settles.
    const settleSubmission = () => {
      submissionsInFlight.current.delete(targetKey)
      submissionsInFlight.current.delete(followReplacementsRef.current(targetKey))
      submissionAnchors.current.delete(targetKey)
      submissionAnchors.current.delete(followReplacementsRef.current(targetKey))
    }

    // Asked of the text that is actually sent, not of what the composer shows.
    // A pasted command longer than the threshold is shown as a placeholder, so
    // reading the display meant it was never recognised as a command and went
    // as an ordinary message.
    const {
      trimmedContent, isCommand, commandName, command, effectiveCommandName, appLocal: appLocalCommand,
    } = readSend(content, Boolean(held))
    const resourceCommand = sessionResourceCommand(content)
    if (resourceCommand) {
      consumeLocalCommand()
      settleSubmission()
      reofferFailedPrompt(targetKey)
      openSessionResources(resourceCommand.tab, resourceCommand.filter)
      return
    }
    // Answered beside the session, never by it: a tmux pane would open its own
    // modal for `/ask`, and an SDK session would take it as a prompt.
    const sideQuestion = selectedSupportsSideQuestions ? sideQuestionCommand(content) : undefined
    if (sideQuestion) {
      consumeLocalCommand()
      settleSubmission()
      reofferFailedPrompt(targetKey)
      openSideQuestion(sideQuestion.question)
      return
    }
    // Goes to Oracle alone: never to this session, and Oracle answers it
    // without starting or steering any session.
    const oraclePrompt = oracleCommand(content)
    if (oraclePrompt) {
      const control = oracleControlRef.current
      if (!oracleIndicator.available || !control) {
        // Never handed to the session instead, which would take it as a
        // prompt. The words stay in the message bar for when Oracle is back.
        settleSubmission()
        setError(
          oracleIndicator.unavailableReason ??
            'Oracle is still connecting. Try again in a moment.',
        )
        return
      }
      consumeLocalCommand()
      settleSubmission()
      reofferFailedPrompt(targetKey)
      // A failure keeps the question in Oracle's own message bar.
      await control.ask(oraclePrompt.prompt, { answerOnly: true })
      return
    }
    if (effectiveCommandName === 'statusline') {
      const input = trimmedContent.slice(commandName.length + 1).trim().toLowerCase()
      if (input === 'off') {
        setStatusline((current) => ({ ...current, enabled: false }))
      } else if (input === 'on') {
        setStatusline((current) => ({ ...current, enabled: true }))
      } else {
        setStatuslineOpen(true)
      }
      consumeLocalCommand()
      settleSubmission()
      reofferFailedPrompt(targetKey)
      return
    }
    if (effectiveCommandName === 'clear') {
      consumeLocalCommand()
      // The session this became. Everything the recovery was carrying has just
      // moved here, and offering it against the key that is gone left the
      // replacement holding an empty, already-answered recovery while its
      // marker went on holding the queue.
      const replacementKey = await clearSelectedConversation()
      focusComposer(replacementKey)
      settleSubmission()
      reofferFailedPrompt(replacementKey ?? targetKey)
      return
    }
    if (effectiveCommandName === 'restart') {
      consumeLocalCommand()
      await restartSelectedSession()
      focusComposer(targetKey)
      settleSubmission()
      reofferFailedPrompt(targetKey)
      return
    }
    if (
      commandName === 'cwd' &&
      !trimmedContent.slice(commandName.length + 1).trim()
    ) {
      consumeLocalCommand()
      setCwdOpen(true)
      settleSubmission()
      reofferFailedPrompt(targetKey)
      return
    }
    const shouldEnqueue =
      enqueue ||
      (target.status === 'running' &&
        isCommand &&
        !command?.allowDuringAgentExecution)
    if (!held) setError(undefined)
    const submission: ComposerSubmission = {
      id: newCollapsedPasteKey(),
      originKey: targetKey,
      text: displayContent,
      pastes: submittedPastes,
      acknowledgesFailure: preview ? undefined : submittedRecoveryToken,
    }
    // Which failure this send is answering, so the recovery that runs after it
    // can tell that one from a failure it has not answered.
    let acknowledgedStamp: string | undefined
    const acknowledgedFailure = submission.acknowledgesFailure
    let admitted = false
    // What became of a held message, for its queue.
    let outcome: HeldDeliveryOutcome | undefined
    try {
      admitted = updateComposerDrafts(held ? [] : [targetKey], (current) => ({
        ...current,
        [targetKey]: held
          // Whatever is being written there meanwhile stays; only this goes.
          ? { ...(current[targetKey] ?? { text: '', pastes: [] }), pendingSubmission: submission }
          : {
              // Sending a history preview does not submit the draft behind it.
              text: preview?.draft || '',
              pastes: preview?.draftPastes || [],
              ...(preview && current[targetKey]?.deliveryUncertain
                ? { deliveryUncertain: true }
                : {}),
              ...(preview && current[targetKey]?.unresolvedPastes
                ? { unresolvedPastes: current[targetKey].unresolvedPastes }
                : {}),
              pendingSubmission: submission,
            },
      }), true)
      if (!admitted) {
        return held
          ? {
              accepted: false,
              message: 'This browser could not save the message before sending it. Try again once it can store data.',
              uncertain: false,
            }
          : undefined
      }
      submissionsInFlight.current.add(targetKey)
      submissionAnchors.current.add(targetKey)
      if (!held) setSending(true)
      // The send goes out alone; reading ahead picks up again once it is answered.
      interruptPrefetch()
      const sendOptions = terminalSendOptions({
        status: target.status,
        provider: target.provider,
        executionMode: target.executionMode,
        enqueue: shouldEnqueue,
        appLocalCommand,
      })
      if (!heldPairingIsCurrent()) return
      const generation = held?.message.pairing.lifecycleGeneration
      const pairingArgument: [generation?: string] = generation === undefined ? [] : [generation]
      const response = await (isCommand
        ? executeCommand(target.computerId, target.id, {
            // A restored prompt can be a slash command, and it answers the
            // failure just as a message does.
            acknowledgesFailure: acknowledgedFailure,
            command: content,
            ...sendOptions,
          }, ...pairingArgument)
        : sendMessage(target.computerId, target.id, {
            // Whatever they were handed back is answered by this, whether
            // they sent it as it was, edited it, or replaced it outright.
            acknowledgesFailure: acknowledgedFailure,
            content,
            ...sendOptions,
          }, ...pairingArgument))
      if (!heldPairingIsCurrent()) return
      if (held && response.computerId !== target.computerId) throw new Error('The reply belongs to a different computer.')
      const updated = currentSessionResponse(response)
      if (!composerMounted.current) {
        return
      }
      const liveKey = followReplacementsRef.current(targetKey)
      // The terminal took it, but Copilot may hold it as pending and log it
      // only later. A send the app queued instead is already shown in the
      // queue, as a prompt that was not there before this send.
      const queuedBefore = new Set((target.queuedPrompts || []).map((prompt) => prompt.id))
      const queuedInstead = Boolean(updated.queuedPrompts?.some((prompt) =>
        !queuedBefore.has(prompt.id) && prompt.content.trim() === content.trim()))
      if (
        !isCommand &&
        !shouldEnqueue &&
        !appLocalCommand &&
        target.executionMode === 'tmux' &&
        !queuedInstead
      ) {
        const echo = createPendingEcho(
          submission.id, content, target.messages, Date.now(), target.messagesStart,
        )
        setPendingEchoes((current) => ({
          ...current,
          [liveKey]: [...(current[liveKey] || []), echo],
        }))
      }
      updateComposerDrafts([], (current) => {
        const draft = current[liveKey]
        if (draft?.pendingSubmission?.id !== submission.id) {
          return current
        }
        return {
          ...current,
          [liveKey]: {
            ...draft,
            pendingSubmission: { ...draft.pendingSubmission, accepted: true },
          },
        }
      })
      retireAttachments(submittedAttachments)
      const acknowledged = acknowledgedFailure
      acknowledgedStamp = acknowledged
      if (restoredDraftStamps.current[liveKey] === acknowledged) {
        forgetRestoredDraft(liveKey)
      }
      // Only the failure this send was answering. A prompt that failed while
      // this one was in flight was held back precisely because the composer
      // was busy, and this answer is older than it: the session rejects the
      // stale record, so dropping the deferred text here left it invisible
      // for good, with the marker on the server still holding the queue.
      const deferred = unshownFailures.current.get(liveKey)
      if (
        !deferred ||
        deferred.stamp === acknowledged ||
        deferred.stamp !== updated.failedPrompt?.failedAt
      ) {
        unshownFailures.current.delete(liveKey)
      }
      const updatedKey = sessionKey(updated)
      if (
        !removedSessions.current.has(updatedKey) &&
        followReplacementsRef.current(updatedKey) === updatedKey
      ) {
        sessionsRef.current = upsertSession(sessionsRef.current, updated)
        setSessions((current) => upsertSession(current, updated))
      }
      if (!isCommand && !shouldEnqueue && !queuedInstead) {
        foregroundHandoff.accepted(updated, sessionEventSequenceRef.current.get(liveKey) || 0)
      }
      outcome = { accepted: true }
    } catch (caught) {
      if (!composerMounted.current || !heldPairingIsCurrent()) {
        return
      }
      // The open session's hand-off, which a held message to another is not.
      if (!held || viewing) foregroundHandoff.clear()
      const liveKey = followReplacementsRef.current(targetKey)
      if (
        liveKey === targetKey &&
        !removedSessions.current.has(targetKey) &&
        !sessionsRef.current.some((entry) => sessionKey(entry) === targetKey)
      ) {
        // A refresh can omit the session while the request is in flight. Put
        // its last known row back before releasing the anchor so the restored
        // draft and error remain reachable after a rejection.
        sessionsRef.current = upsertSession(sessionsRef.current, target)
        setSessions((current) =>
          current.some((entry) => sessionKey(entry) === targetKey)
            ? current
            : upsertSession(current, target),
        )
      }
      const receipt = submissionReceiptFromError(caught)
      const awaitingReplacement = receipt && receipt.sessionId !== target.id && liveKey === targetKey &&
        !removedSessions.current.has(`${target.computerId}:${receipt.sessionId}`)
      const refusal: HeldDeliveryOutcome = {
        accepted: false,
        message: caught instanceof Error ? caught.message : String(caught),
        uncertain: deliveryUncertaintyFromError(caught) ?? true,
      }
      if (!removedSessions.current.has(liveKey) || clearingSessions.current.has(liveKey) || awaitingReplacement) {
        if (receipt?.accepted) {
          acknowledgedStamp = submission.acknowledgesFailure
          updateComposerDrafts([], (current) => {
            const draft = current[liveKey]
            if (draft?.pendingSubmission?.id !== submission.id) {
              return current
            }
            return {
              ...current,
              [liveKey]: {
                ...draft,
                pendingSubmission: { ...draft.pendingSubmission, accepted: true },
              },
            }
          })
          retireAttachments(submittedAttachments)
          const tokens = acceptedSubmissionTokens.current.get(liveKey) ?? new Set<string>()
          if (acknowledgedFailure) tokens.add(acknowledgedFailure)
          if (receipt.failedAt) tokens.add(receipt.failedAt)
          acceptedSubmissionTokens.current.set(liveKey, tokens)
          const handed = restoredDraftStamps.current[liveKey]
          if (handed && tokens.has(handed)) {
            forgetRestoredDraft(liveKey)
          }
          const deferred = unshownFailures.current.get(liveKey)
          if (deferred && tokens.has(deferred.stamp)) unshownFailures.current.delete(liveKey)
          if (receipt.failedAt) warnedUncertain.current.set(liveKey, receipt.failedAt)
          outcome = { accepted: true }
        } else if (held) {
          // A held message stays first in its queue rather than coming back
          // into a composer that may hold something else by now.
          updateComposerDrafts([], (current) => {
            const draft = current[liveKey]
            if (draft?.pendingSubmission?.id !== submission.id) {
              return current
            }
            const { pendingSubmission: _refused, ...remaining } = draft
            return writeComposerContent({ ...current, [liveKey]: remaining }, liveKey, remaining)
          })
          outcome = refusal
        } else {
          // A refusal of a Send that carried no token names the failure whose
          // resend is still open. While a queue waits behind that failure,
          // its line answers it, so the words stay the person's own (and a
          // copy parked behind a preview keeps its own binding); with nothing
          // waiting there is no line, and they take it on.
          const othersFailure = acknowledgedFailure === undefined &&
            receipt?.failedAt !== undefined && Boolean(liveSessionFor(liveKey)?.queuedPrompts?.length)
          const token = othersFailure ? undefined : receipt?.failedAt ?? acknowledgedFailure
          // #1052: a refusal of a token nothing answers to any more releases
          // it: the words stay, and the next Send is a new message rather
          // than the same refusal again. Somebody answered that failure,
          // perhaps by sending it, so the copy says it may already have
          // arrived. A lost answer keeps the token, and so does a 409 whose
          // body did not confirm the refusal, or a send that did not carry
          // the copy's token, such as one from a history preview.
          const copyToken = restoredDraftStamps.current[liveKey]
          const spent = acknowledgedFailure !== undefined && acknowledgedFailure === copyToken &&
            !receipt && caught instanceof SubmissionError && caught.statusCode === 409 &&
            caught.uncertainDelivery === false &&
            !recoveryClaimLive(liveKey) && !answersFailure(acknowledgedFailure, liveSessionFor(liveKey)?.failedPrompt)
          if (spent) {
            forgetRestoredDraft(liveKey)
          } else if (token) {
            rememberRestoredDraft(liveKey, token, displayContent, true)
            handledFailures.current.set(liveKey, token)
            if (unshownFailures.current.get(liveKey)?.stamp === token) unshownFailures.current.delete(liveKey)
          }
          restoreComposerSubmission(
            targetKey,
            submission,
            spent || (deliveryUncertaintyFromError(caught) ?? true),
          )
        }
        if (
          !held && (
            (selectedRef.current && sessionKey(selectedRef.current) === liveKey) ||
            (!selectedRef.current && selectedKey === liveKey)
          )
        ) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      } else if (held) {
        // Its session is gone, and its queue with it.
        outcome = refusal
      }
    } finally {
      if (composerMounted.current && heldPairingIsCurrent()) {
        const liveKey = followReplacementsRef.current(targetKey)
        settleSubmission()
        if (!held) setSending(false)
        // The composer is free again, so anything held back while it was busy
        // is offered now. Waiting for the next draft change left a failure
        // holding the queue with nothing on screen to answer it.
        const stillDeferred = unshownFailures.current.get(liveKey)
        if (admitted && stillDeferred) {
          handledFailures.current.delete(liveKey)
          restoreFailedPromptRef.current(
            liveKey,
            stillDeferred.content,
            stillDeferred.stamp,
          )
        } else if (admitted && (
          // A response can precede the event that clears its failure marker.
          // Reoffering that same failure would put an accepted prompt back.
          acknowledgedStamp === undefined ||
          failureStampFor(liveKey) !== acknowledgedStamp
        )) {
          reofferFailedPrompt(liveKey)
        }
        // A held message goes out beside whatever is being written; the caret stays put.
        if (!held) focusComposer(liveKey)
      }
    }
    return outcome
  }

  /** Unpairing discards a computer's drafts, even if it is paired again before queued work runs. */
  function unpairedSince(computerId: string, intakeSequence: number) {
    return (computerEventSequenceRef.current.get(computerId) || 0) > intakeSequence
  }

  function isCurrentPairing(pairing: CapturedPairing) {
    const computer = computersRef.current.find(({ id }) => id === pairing.computerId)
    return computer !== undefined && computer.lifecycleGeneration === pairing.lifecycleGeneration &&
      !unpairedSince(pairing.computerId, pairing.intakeSequence)
  }

  async function transcribeFile(
    file: File,
    targetSession: ManagedSession | undefined,
    intakeSequence: number,
    capturedOwner: CapturedTranscriptionOwner | Promise<CapturedTranscriptionOwner>,
    reportBatchError?: (message: string) => void,
    kept?: KeptAudio,
  ) {
    if (!targetSession || unpairedSince(targetSession.computerId, intakeSequence)) {
      kept?.end()
      return
    }
    const targetKey = sessionKey(targetSession)
    setTranscribing(true)
    if (!reportBatchError) setError(undefined)
    try {
      const capture = await capturedOwner
      if (unpairedSince(targetSession.computerId, intakeSequence)) return
      if ('error' in capture) throw capture.error
      const { owner } = capture
      const result = await (owner ? transcribeAudio(file, owner) : transcribeAudio(file))
      if (unpairedSince(targetSession.computerId, intakeSequence)) return
      if (!appendComposerForKey(targetKey, result.transcript)) {
        void kept?.leave(removedSessions.current.has(followReplacementsRef.current(targetKey)) ? undefined
          : UNSAVED)
      } else kept?.end(true)
      if (
        selectedRef.current &&
        sessionKey(selectedRef.current) === targetKey
      ) {
        window.requestAnimationFrame(() => focusComposer(targetKey))
      }
    } catch (caught) {
      if (!unpairedSince(targetSession.computerId, intakeSequence) && await kept?.leave(caught)) return
      const reportError = reportBatchError ?? setError
      reportError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      // Its session is gone with its computer. After the others it does nothing.
      kept?.end()
      setTranscribing(false)
      if (audioInputRef.current) {
        audioInputRef.current.value = ''
      }
    }
  }

  function releaseRecording() {
    if (recordingTimerRef.current !== undefined) {
      window.clearInterval(recordingTimerRef.current)
      recordingTimerRef.current = undefined
    }
    recordingMicrophoneRef.current?.release(recordingChunksRef.current.length > 0)
    recordingMicrophoneRef.current = undefined
    mediaRecorderRef.current = undefined
    setRecordingAwake(false)
    setRecording(false)
    setRecordingSeconds(0)
  }

  /** Live dictation into the selected session, or recording when it cannot run. */
  function startDictation() {
    if (!selected || !selectedKey || recordingStartupRef.current || mediaRecorderRef.current ||
        recording || transcribing || uploadingFile ||
        liveDictation.status !== 'idle') {
      return
    }
    setError(undefined)
    dictationTargetRef.current = followReplacementsRef.current(selectedKey)
    setDictationTarget(selectedKey)
    void liveDictation.start()
  }

  /** Stops dictation and has its final words sent, queued, or saved once they are stored. */
  function sendAfterDictation(action: DeferredDictationSend['action']) {
    const key = dictationTargetRef.current
    if (!key) return
    dictationSendRef.current = { key, action }
    announceCategory(action === 'queue' ? 'Queuing once dictation finishes'
      : action === 'save-edit' ? 'Saving once dictation finishes' : 'Sending once dictation finishes')
    if (liveDictation.status !== 'finishing') liveDictation.stop()
  }

  /** Stores what dictation leaves in a session's draft, as an edit of what is there. */
  function storeDictatedDraft(rawKey: string, value: string, selection?: [number, number]): boolean | undefined {
    const targetKey = followReplacementsRef.current(rawKey)
    if (removedSessions.current.has(targetKey)) return undefined
    let unchanged = false
    const saved = updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey] || { text: '', pastes: [] }
      const next = writeComposerEdit(current, targetKey, reconcileComposerEdit(existing, value))
      unchanged = next === current
      return next
    }) || unchanged
    reconcileComposerAttachmentRows(targetKey)
    if (!selection) return saved
    window.requestAnimationFrame(() => {
      const textarea = composerRef.current
      if (textarea && document.activeElement === textarea && selectedKeyStateRef.current === targetKey) {
        textarea.setSelectionRange(selection[0], selection[1])
      }
    })
    return saved
  }

  async function startRecording(owner: AudioOwnerPin | undefined) {
    if (
      !selected ||
      recordingStartupRef.current ||
      mediaRecorderRef.current ||
      recording ||
      transcribing ||
      uploadingFile ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined'
      ) {
        setError('Microphone recording is not supported in this browser')
      }
      letGo()
      return
    }
    const startup = { cancelled: false }
    recordingStartupRef.current = startup
    setRecordingAwake(true)
    setError(undefined)
    try {
      const current = await getTranscriptionOwner()
      if (startup.cancelled) return
      if (!sameAudioOwnerPin(owner, current)) throw new Error(DICTATION_OWNER_CHANGED_MESSAGE)
      const microphone = await openMicrophone()
      if (startup.cancelled) {
        microphone.release(false)
        return
      }
      recordingMicrophoneRef.current = microphone
      const preferredType = [
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
      ].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(
        microphone.stream,
        preferredType ? { mimeType: preferredType } : undefined,
      )
      mediaRecorderRef.current = recorder
      recordingChunksRef.current = []
      recordingSessionRef.current = selected
      recordingIntakeSequenceRef.current = eventSequenceRef.current
      discardRecordingRef.current = false
      const kept = keepAudio(recordingOrigin(sessionKey(selected)), recorder.mimeType || 'audio/webm')
      recordingKeptRef.current = kept
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size > 0) {
          recordingChunksRef.current.push(event.data)
          kept.append(event.data)
        }
      })
      recorder.addEventListener('stop', () => {
        const chunks = recordingChunksRef.current
        const targetSession = recordingSessionRef.current
        const discarded = discardRecordingRef.current
        const mimeType = recorder.mimeType || chunks[0]?.type || 'audio/webm'
        releaseRecording()
        recordingChunksRef.current = []
        recordingSessionRef.current = undefined
        if (discarded || chunks.length === 0) {
          kept.end()
          return
        }
        const extension = mimeType.includes('mp4') ? 'm4a' : 'webm'
        const file = new File(chunks, `recording.${extension}`, {
          type: mimeType,
        })
        const intakeSequence = recordingIntakeSequenceRef.current
        const releaseIntake = holdAttachmentIntake()
        void queueAttachmentWork(() => transcribeFile(file, targetSession, intakeSequence, { owner }, undefined, kept))
          .then(releaseIntake, releaseIntake)
      })
      recorder.addEventListener('error', () => {
        releaseRecording()
        setError('The microphone recording failed')
      })
      recorder.start(1_000)
      recordingStartedAtRef.current = Date.now()
      setRecording(true)
      setRecordingSeconds(0)
      recordingTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor(
          (Date.now() - recordingStartedAtRef.current) / 1_000,
        )
        setRecordingSeconds(elapsed)
        if (elapsed >= 15 * 60 && recorder.state !== 'inactive') {
          recorder.stop()
        }
      }, 250)
    } catch (caught) {
      if (startup.cancelled) return
      recordingMicrophoneRef.current?.release(false)
      releaseRecording()
      setError(
        caught instanceof DOMException && caught.name === 'NotAllowedError'
          ? 'Microphone permission was denied'
          : caught instanceof Error
            ? caught.message
            : String(caught),
      )
    } finally {
      if (recordingStartupRef.current === startup) recordingStartupRef.current = undefined
      if (!mediaRecorderRef.current) letGo()
    }
  }

  function stopRecording(discard = false) {
    if (recordingStartupRef.current) {
      recordingStartupRef.current.cancelled = true
      letGo()
    }
    // Cancelled at any time before the recorder's stop event, its audio goes nowhere.
    if (discard) discardRecordingRef.current = true
    const recorder = mediaRecorderRef.current
    if (!recorder) releaseRecording()
    // Stopped before, its last audio and its stop event are still to come.
    else if (recorder.state !== 'inactive') recorder.stop()
  }

  async function uploadFile(
    attachment: ComposerAttachment,
    reportError: (message: string) => void = setError,
  ) {
    const { file, reference } = attachment
    if (!file && !reference) {
      updateAttachment(attachment.ownerKey, attachment.id, {
        status: 'failed',
        error: 'Select the file again before retrying this upload.',
        retryable: false,
      })
      return
    }
    // Only its own draft waits for a reference (awaitsFile), and only while it names it.
    if (file) setUploadingFile(true)
    updateAttachment(attachment.ownerKey, attachment.id, {
      status: 'uploading',
      error: undefined,
      retryable: undefined,
    })
    try {
      const { file: uploaded, summaryOnly } = reference
        ? await createSessionReference(attachment.computerId, attachment.sessionId, reference)
        : { file: await uploadSessionFile(attachment.computerId, attachment.sessionId, file!) }
      // The reader types on while the hub writes a reference's file.
      if (reference) await compositionOver(composerRef.current)
      const promptText = `Attached file: \`${uploaded.path}\``
      const liveAttachment = currentAttachment(attachment.id)
      if (!liveAttachment) {
        return
      }
      const draft = composerDraftsRef.current[liveAttachment.ownerKey]
      if (reference && !(draft && textHasAttachment(
        durableComposerDraft(liveAttachment.ownerKey, draft).text, liveAttachment,
        composerAttachmentsRef.current[liveAttachment.ownerKey] || [], listedTitle,
      ))) {
        // Only a message on its way may still name it, and can come back refused.
        updateAttachment(liveAttachment.ownerKey, liveAttachment.id, notAddedYet)
        return
      }
      const append = () => appendComposerForKey(liveAttachment.ownerKey, promptText, false)
      if (reference && composerRef.current && selectedKeyStateRef.current === liveAttachment.ownerKey) {
        keepingCaret(composerRef.current, append)
      } else {
        append()
      }
      updateAttachment(liveAttachment.ownerKey, attachment.id, {
        status: 'attached',
        promptText,
        ...(reference ? { size: uploaded.size, summaryOnly } : {}),
      })
      if (
        !reference &&
        selectedRef.current &&
        sessionKey(selectedRef.current) === liveAttachment.ownerKey
      ) {
        window.requestAnimationFrame(() => focusComposer(liveAttachment.ownerKey))
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      const liveAttachment = currentAttachment(attachment.id)
      if (liveAttachment) {
        updateAttachment(liveAttachment.ownerKey, attachment.id, {
          status: 'failed',
          error: message,
          retryable: true,
        })
        reportError(message)
      }
    } finally {
      if (file) {
        setUploadingFile(false)
        if (audioInputRef.current) {
          audioInputRef.current.value = ''
        }
      }
    }
  }

  async function processAttachedFiles(
    files: File[],
    targetSession: ManagedSession,
    capturedOwner: Promise<CapturedTranscriptionOwner> | undefined,
    preflightErrors = new Map<
      File,
      { message: string; retryable: boolean }
    >(),
    releaseIntake?: () => void,
    intakeSequence = eventSequenceRef.current,
  ) {
    if (unpairedSince(targetSession.computerId, intakeSequence)) return
    const targetKey = sessionKey(targetSession)
    const liveKey = followReplacementsRef.current(targetKey)
    const lineageAvailable =
      !removedSessions.current.has(targetKey) || liveKey !== targetKey
    let liveTarget = resolveAttachmentTarget(targetSession)
    if (!liveTarget && !lineageAvailable) {
      return
    }
    if (!liveTarget && files.some((file) => !isAudioFile(file))) {
      liveTarget = await waitForAttachmentTarget(targetSession)
      if (unpairedSince(targetSession.computerId, intakeSequence)) return
    }
    if (!liveTarget && files.some((file) => !isAudioFile(file))) {
      clipboardPasteBatchesRef.current.delete(liveKey)
    }
    const processableFiles = liveTarget
      ? files
      : files.filter(isAudioFile)
    if (processableFiles.length === 0) {
      return
    }
    const ownerKey = liveTarget ? sessionKey(liveTarget) : liveKey
    const attachedFiles = attachmentFilesRef.current.get(ownerKey) ||
      new Set<File>()
    attachmentFilesRef.current.set(ownerKey, attachedFiles)
    const work: Array<
      | { file: File; audio: true }
      | { attachment: ComposerAttachment; audio: false }
    > = []
    const attachments: ComposerAttachment[] = []
    for (const file of processableFiles) {
      if (attachedFiles.has(file)) {
        continue
      }
      attachedFiles.add(file)
      if (isAudioFile(file)) {
        work.push({ file, audio: true })
      } else if (liveTarget) {
        const preflightError = preflightErrors.get(file)
        const error = preflightError?.message ?? devTunnelsUploadError(file) ?? sessionFileValidationError(file)
        const attachment: ComposerAttachment = {
          id: attachmentId(),
          ownerKey,
          computerId: liveTarget.computerId,
          sessionId: liveTarget.id,
          name: file.name,
          size: file.size,
          file,
          status: error ? 'failed' : 'uploading',
          ...(error ? { error } : {}),
          ...(preflightError?.retryable ? { retryable: true } : {}),
        }
        attachments.push(attachment)
        work.push({ attachment, audio: false })
      }
    }
    if (attachments.length > 0) {
      updateComposerAttachments((current) => ({
        ...current,
        [ownerKey]: [...(current[ownerKey] || []), ...attachments],
      }))
    }
    // Every file now has its row. Audio has none and holds until transcribed.
    if (!work.some((item) => item.audio)) {
      releaseIntake?.()
    }
    if (work.some((item) => item.audio || item.attachment.status !== 'failed')) {
      setError(undefined)
    }
    const batchErrors = new Set<string>()
    const reportBatchError = (message: string) => {
      batchErrors.add(message)
      setError([...batchErrors].join(' '))
    }
    for (const item of work) {
      if (item.audio) {
        try {
          if (capturedOwner && (
            !removedSessions.current.has(targetKey) ||
            followReplacementsRef.current(targetKey) !== targetKey
          )) {
            await transcribeFile(item.file, targetSession, intakeSequence, capturedOwner, reportBatchError)
          }
        } finally {
          for (const key of new Set([
            ownerKey,
            followReplacementsRef.current(ownerKey),
          ])) {
            const retained = attachmentFilesRef.current.get(key)
            retained?.delete(item.file)
            if (retained?.size === 0) {
              attachmentFilesRef.current.delete(key)
            }
          }
        }
      } else if (item.attachment.status !== 'failed') {
        const current = currentAttachment(item.attachment.id)
        if (current) {
          await uploadFile(current, reportBatchError)
        }
      }
    }
  }

  function queueAttachmentWork(run: () => Promise<void>): Promise<void> {
    const queued = attachmentQueueRef.current
      ? attachmentQueueRef.current.then(run)
      : run()
    const tracked = queued.finally(() => {
      if (attachmentQueueRef.current === tracked) {
        attachmentQueueRef.current = undefined
      }
    })
    attachmentQueueRef.current = tracked
    return tracked
  }

  function holdAttachmentIntake(): () => void {
    pendingAttachmentIntakeRef.current += 1
    let held = true
    return () => {
      if (held) {
        held = false
        pendingAttachmentIntakeRef.current -= 1
      }
    }
  }

  function attachedFiles(
    files: File[],
    targetSession: ManagedSession | undefined = selected,
    deduplicateClipboard = false,
  ): Promise<void> {
    if (!targetSession) {
      return Promise.resolve()
    }
    if (recording) {
      setError('Stop recording before attaching files.')
      return Promise.resolve()
    }
    const intakeSequence = eventSequenceRef.current
    // Capture before the batch can wait behind another upload or clipboard preflight.
    const capturedOwner = files.some(isAudioFile)
      ? getTranscriptionOwner().then((owner) => ({ owner }), (error: unknown) => ({ error }))
      : undefined
    if (deduplicateClipboard) {
      const ownerKey = followReplacementsRef.current(sessionKey(targetSession))
      const now = Date.now()
      const releaseIntake = holdAttachmentIntake()
      const work = queueAttachmentWork(async () => {
        setUploadingFile(true)
        try {
          const preflightErrors = new Map<
            File,
            { message: string; retryable: boolean }
          >()
          const validFiles: File[] = []
          for (const file of files) {
            const validationError = isAudioFile(file)
              ? undefined
              : devTunnelsUploadError(file) ?? sessionFileValidationError(file)
            if (validationError) {
              preflightErrors.set(file, {
                message: validationError,
                retryable: false,
              })
            } else {
              validFiles.push(file)
            }
          }
          const fingerprintResults: PromiseSettledResult<string>[] = []
          for (const file of validFiles) {
            try {
              fingerprintResults.push({
                status: 'fulfilled',
                value: await clipboardFileFingerprint(file),
              })
            } catch (reason) {
              fingerprintResults.push({ status: 'rejected', reason })
            }
          }
          const fingerprints = new Map<File, string>()
          for (const [index, result] of fingerprintResults.entries()) {
            const file = validFiles[index]!
            if (result.status === 'fulfilled') {
              fingerprints.set(file, result.value)
            } else {
              preflightErrors.set(file, {
                message: result.reason instanceof Error
                  ? result.reason.message
                  : String(result.reason),
                retryable: true,
              })
            }
          }
          const recent = clipboardPasteBatchesRef.current.get(ownerKey)
          const queuedFiles = files.filter((file) => {
            const fingerprint = fingerprints.get(file)
            return preflightErrors.has(file) ||
              fingerprint === undefined ||
              !recent ||
              now - recent.at >= 1_500 ||
              !recent.fingerprints.has(fingerprint)
          })
          clipboardPasteBatchesRef.current.set(ownerKey, {
            at: now,
            fingerprints: new Set(fingerprints.values()),
          })
          if (queuedFiles.length > 0) {
            await processAttachedFiles(
              queuedFiles,
              targetSession,
              capturedOwner,
              preflightErrors,
              releaseIntake,
              intakeSequence,
            )
          }
        } finally {
          setUploadingFile(false)
        }
      })
      void work.then(releaseIntake, releaseIntake)
      return work
    }
    if (files.length === 0) {
      return Promise.resolve()
    }
    const releaseIntake = holdAttachmentIntake()
    const work = queueAttachmentWork(() =>
      processAttachedFiles(files, targetSession, capturedOwner, undefined, releaseIntake, intakeSequence),
    )
    void work.then(releaseIntake, releaseIntake)
    return work
  }

  /** Writes a chosen session's name where its `@` was typed, and attaches a file about it. */
  function referToSession(target: ManagedSession, start: number, end: number) {
    if (!selected) return
    const name = mentionName(target.title)
    const written = `@${name} `
    const box = composerRef.current
    if (!box) return
    box.focus({ preventScroll: true })
    keepingCaret(box, () => replaceComposerRange(start, end, written), start + written.length)
    const ownerKey = sessionKey(selected)
    const reference = { computerId: target.computerId, sessionId: target.id }
    // One file serves every mention of the session in this draft. One that came
    // with a queued message has no row yet, which keeps the name it is under.
    const line = attachesReference(composerDraftsRef.current[ownerKey]?.text ?? '', target, computersRef.current)
    const rows = composerAttachmentsRef.current[ownerKey] || []
    if (line && rows.some(({ promptText }) => promptText === line)) return
    const unfinished = rows.find((attachment) =>
      !line && attachment.status !== 'attached' && attachment.reference?.computerId === target.computerId &&
      attachment.reference.sessionId === target.id)
    if (unfinished) {
      // Its session may have a new name since; the draft can have it under either.
      if (unfinished.name !== name) {
        updateAttachment(ownerKey, unfinished.id, { name, reference: {
          ...reference, mentionedAs: [...(unfinished.reference?.mentionedAs ?? []), unfinished.name],
        } })
      }
      if (unfinished.status === 'failed') void retryAttachment(unfinished)
      return
    }
    const attachment: ComposerAttachment = {
      id: attachmentId(),
      ownerKey,
      computerId: selected.computerId,
      sessionId: selected.id,
      name,
      size: 0,
      reference,
      ...(line ? { status: 'attached', promptText: line } : { status: 'uploading' }),
    }
    updateComposerAttachments((current) => ({
      ...current,
      [ownerKey]: [...(current[ownerKey] || []), attachment],
    }))
    if (!line) void uploadFile(attachment)
  }

  function retryAttachment(attachment: ComposerAttachment): Promise<void> {
    // On its way from here on, also while it waits behind other uploads: a
    // message waits for it, and asked for twice, it is tried once.
    const asked = currentAttachment(attachment.id)
    if (asked?.status !== 'failed') return Promise.resolve()
    updateAttachment(asked.ownerKey, asked.id, { status: 'uploading', error: undefined, retryable: undefined })
    const retry = async () => {
      const live = currentAttachment(attachment.id)
      if (!live) return
      if (live.file || live.reference) setError(undefined)
      await uploadFile(live)
    }
    return asked.reference ? retry() : queueAttachmentWork(retry)
  }

  function audioFileChanged(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || [])
    if (files.length > 0) {
      void attachedFiles(files)
    }
  }

  function audioDropped(event: ReactDragEvent<HTMLDivElement>) {
    const files = Array.from(event.dataTransfer.files)
    if (files.length === 0) {
      return
    }
    event.preventDefault()
    // Its path would land in the stored draft behind the words being dictated.
    if (dictationHere) return
    void attachedFiles(files)
  }


  function insertWorkspaceFile(target: ManagedSession, file: WorkspaceFile, ask: boolean) {
    const current = selectedRef.current
    const targetKey = sessionKey(target)
    if (
      !current ||
      sessionKey(current) !== targetKey ||
      current.cwd !== target.cwd ||
      removedSessions.current.has(targetKey)
    ) {
      setError('Reopen this file from the current session before adding a reference.')
      return
    }
    if (!computersRef.current.some((computer) => computer.id === target.computerId && computer.online)) {
      setError(`Reconnect ${target.computerName} to add a file reference.`)
      return
    }
    appendComposerForKey(
      targetKey,
      workspaceFilePrompt(target.cwd, file.path, ask),
    )
    setWorkspaceOpen(false)
    setWorkspaceInitialPath(undefined)
    setWorkspaceInitialKind(undefined)
    window.requestAnimationFrame(() => focusComposer(targetKey))
  }

  function askAboutKnowledgeFile(file: WorkspaceFile) {
    if (
      !selected ||
      !activeRoot ||
      !rootsRef.current.some((root) => root.id === activeRoot.id) ||
      !computersRef.current.some((computer) => computer.id === activeRoot.computerId && computer.online) ||
      knowledgeAskUnavailableReason ||
      knowledgeLoading ||
      knowledgeFile !== file ||
      knowledgeViewOwnerKey.current !== selectedKey ||
      removedSessions.current.has(sessionKey(selected))
    ) {
      setError(
        knowledgeAskUnavailableReason ||
          'Wait for the file to finish opening in this session before asking about it.',
      )
      return
    }
    const targetKey = sessionKey(selected)
    appendComposerForKey(
      targetKey,
      workspaceFilePrompt(activeRoot.path, file.path, true),
    )
    setKnowledgeMode(drawerIsOverlay() ? 'hidden' : 'docked')
    setSidebarOpen(false)
    window.requestAnimationFrame(() => focusComposer(targetKey))
  }



  /**
   * Opens a waiting message for rewriting without taking it out of the queue.
   *
   * Editing used to remove it, so a reader who changed their mind, or simply
   * closed the app, had silently taken their own message off the queue. It
   * stays where it is; Enter writes the change back to it, and the send button
   * is what takes it out and sends it now.
   */
  /**
   * Why an edited message cannot be sent now, if it cannot.
   *
   * Send means send. Nothing can go ahead of work already waiting, and a
   * command the agent will not take mid-turn is queued rather than run, so
   * offering Send in those cases promised something that could not happen and
   * quietly put the message at the back instead. Saving keeps its place, which
   * is what the reader wanted from a queued message anyway.
   */
  // Only while the message being rewritten belongs to the session on screen.
  const editingQueuedPromptId = selectedKey
    ? editingQueuedPrompts[selectedKey]
    : undefined
  const queuedEditUnconfirmed = Boolean(selectedKey && editingQueuedPromptId &&
    unconfirmedQueuedPrompts[selectedKey] === editingQueuedPromptId)
  const selectedComposerPastes = selectedKey ? composerDrafts[selectedKey]?.pastes : undefined
  const terminalDraftExpandedContent = expandComposerPastes(
    composer,
    activeComposerPastes(composer, selectedComposerPastes || []),
  )
  const readonlyResourceCommand = useMemo(() => editingQueuedPromptId ? undefined : sessionResourceCommand(
    terminalDraftExpandedContent,
  ), [editingQueuedPromptId, terminalDraftExpandedContent])
  function forgetQueuedEdit(key: string, promptId: string) {
    updateComposerDrafts([], (current) => {
      const draft = current[key]
      if (draft?.queuedEdit?.promptId !== promptId) return current
      const { queuedEdit: _released, ...remaining } = draft
      return writeComposerContent({ ...current, [key]: remaining }, key, remaining)
    })
  }

  function editQueuedPrompt(prompt: QueuedPrompt) {
    if (!selected || queueActionId || sending || selected.queuedDispatch || selectedRetained) {
      return
    }
    // Already rewriting this one. Starting again would put the queued text
    // back over whatever has been typed since.
    if (editingQueuedPromptId === prompt.id) {
      return
    }
    // Work begun before the rewrite would otherwise land inside it with no
    // row in its baseline, so canceling would discard it.
    if (recording) {
      setError('Stop recording before editing a queued message.')
      return
    }
    // The draft it would replace is still taking dictated words.
    if (dictationHere) {
      setError('Finish dictation before editing a queued message.')
      return
    }
    if (pendingAttachmentIntakeRef.current > 0) {
      setError(
        'Wait for the attachment or transcription to finish before editing a queued message.',
      )
      return
    }
    // Rewriting a different one, with changes that have not been saved.
    // Replacing the marker silently detaches that rewrite and leaves it in the
    // composer beside a message still waiting, which is how the same thing
    // gets sent twice.
    //
    // Asked of the marker itself rather than of this session's view of it: it
    // becomes undefined when the reader is looking elsewhere, so checking that
    // let an edit started in another session quietly replace one in progress.
    // Whatever was already written here is not this queued message, and the
    // composer holds one draft per session. Overwriting it loses that writing,
    // and Escape would then clear what was left in its place.
    //
    // What the reader actually wrote, not what is on screen: while they are
    // walking back through what they sent, the composer shows an old message
    // and their own text is held in the history record.
    const history = selectedKey
      ? composerHistoryRef.current[selectedKey]
      : undefined
    const unsent = history ? history.draft : composer
    if (unsent.trim() || (selectedKey && composerDraftsRef.current[selectedKey]?.pendingSubmission)) {
      setError(
        'There is already something written here. Send it or clear it before editing a queued message.',
      )
      return
    }
    const key = sessionKey(selected)
    const attachmentIds = (composerAttachmentsRef.current[key] || []).map(
      (attachment) => attachment.id,
    )
    if (updateComposerDrafts([key], (current) => ({
      ...current,
      [key]: {
        text: prompt.content,
        pastes: [],
        queuedEdit: {
          promptId: prompt.id,
          ...(attachmentIds.length > 0 ? { attachmentIds } : {}),
        },
      },
    }), true)) {
      focusComposer(key)
    }
  }

  function cancelQueuedPromptEdit() {
    // Not while the rewriting is being written back. Leaving is meant to leave
    // the message as it was, and letting go here only closes the editor -- the
    // request already on its way still lands, and the message changes anyway,
    // with nothing on screen saying so.
    if (queueActionId) {
      setError(selectedKey && queuedDispatchInFlight.current.has(selectedKey)
        ? 'This message is still being dispatched. Wait for its outcome.'
        : 'This message is still being saved. Try again in a moment.')
      return
    }
    if (queuedEditUnconfirmed && !window.confirm(
      'Delivery was not confirmed. Check the provider before discarding this rewrite. Leaving the editor does not cancel provider work.',
    )) return
    if (!selectedKey) return
    const baseline = new Set(
      composerDraftsRef.current[selectedKey]?.queuedEdit?.attachmentIds || [],
    )
    const attachments = composerAttachmentsRef.current[selectedKey] || []
    discardAttachmentsById(
      attachments
        .filter((attachment) => !baseline.has(attachment.id))
        .map((attachment) => attachment.id),
    )
    const retainedPromptText = attachments
      .filter((attachment) =>
        baseline.has(attachment.id) && attachment.promptText !== undefined,
      )
      .map((attachment) => attachment.promptText!)
      .join('\n\n')
    updateComposerDrafts([selectedKey], (current) => {
      if (retainedPromptText) {
        return writeComposerContent(current, selectedKey, {
          text: retainedPromptText,
          pastes: [],
        })
      }
      const { [selectedKey]: _left, ...rest } = current
      return rest
    })
  }

  /** Writes the composer back to the message it was opened from. */
  // A message being rewritten is still an ordinary waiting message: the agent
  // can reach it and send it, and it can be removed from the row beside the
  // composer. Either way it is no longer there to be written back to, and the
  // banner would go on offering a Save that could not succeed.
  //
  // The rewriting is not thrown away. Whatever has been typed stays in the
  // composer as an ordinary draft, so nothing the reader wrote is lost to a
  // race they could not see.
  useEffect(() => {
    const keys = Object.keys(editingQueuedPrompts)
    if (!keys.length || !sessions.length) {
      return
    }
    // A marker is only let go of when the session it belongs to is here and
    // has actually said the message is gone. Absent is not gone: a listing
    // that never reached that computer carries none of its sessions, and a
    // terminal session that is merely not open is still stored with its queue
    // and comes back on recovery. Reading either as deletion turned the
    // rewrite into an ordinary draft standing beside a message still queued,
    // which is how the same thing gets delivered twice.
    //
    // A marker left behind costs nothing now that each session has its own: it
    // blocks no other session, and it is answered the moment its own comes
    // back.
    const stale = keys.filter((key) => {
      const owner = sessions.find((session) => sessionKey(session) === key)
      if (!owner || !owner.queuedPrompts) {
        return false
      }
      if (
        owner.queuedDispatch?.promptId === editingQueuedPrompts[key] ||
        queuedDispatchInFlight.current.get(key) === editingQueuedPrompts[key] ||
        submissionsInFlight.current.has(key) ||
        unconfirmedQueuedPrompts[key] === editingQueuedPrompts[key]
      ) return false
      // Not while the session is working. A drain takes the prompt off before
      // it dispatches and puts it back if it cannot go, so an absence seen
      // then says nothing -- and letting the marker go in that window left the
      // rewrite as an ordinary draft beside the message that came back.
      if (owner.status === 'running' || owner.status === 'waiting') {
        return false
      }
      return !owner.queuedPrompts.some(
        (prompt) => prompt.id === editingQueuedPrompts[key],
      )
    })
    if (!stale.length) {
      return
    }
    updateComposerDrafts([], (current) => {
      let next = current
      for (const key of stale) {
        const draft = next[key]
        if (draft?.queuedEdit?.promptId !== editingQueuedPrompts[key]) continue
        const { queuedEdit: _released, ...remaining } = draft
        next = writeComposerContent({ ...next, [key]: remaining }, key, remaining)
      }
      return next
    })
  }, [editingQueuedPrompts, unconfirmedQueuedPrompts, sessions])

  /** Applies a session to the list, and to what this turn can read back. */
  // `setSessions` schedules; `sessionsRef` is what anything already running
  // reads. Without both, the next drag in the lane resumed from the order that
  // had just been refused and asked for it again.
  function applySession(session: ManagedSession) {
    sessionsRef.current = upsertSession(sessionsRef.current, session)
    setSessions((current) => upsertSession(current, session))
  }

  /** Whether a session is still one the app knows about. */
  // A response can come back after the session it is about has been deleted.
  // Upserting then puts the session back: one nothing can be done with, that
  // no later event will clear, because its removal has already been and gone.
  function stillListed(session: ManagedSession): boolean {
    const key = sessionKey(session)
    // The tombstone first. A removal event and this reply can arrive between
    // renders, and the list read here is the one from the last render -- so a
    // session already known to be gone was still found in it.
    if (removedSessions.current.has(key)) {
      return false
    }
    return sessionsRef.current.some(
      (candidate) => sessionKey(candidate) === key,
    )
  }

  /** Whether the text names a command this app answers rather than the agent. */
  function isWebOnlyCommand(text: string): boolean {
    if (!text.startsWith('/')) {
      return false
    }
    const name = text.slice(1).split(/\s+/, 1)[0].toLowerCase()
    return webCommands.some(
      (candidate) =>
        (candidate.name !== 'ask' || selectedSupportsSideQuestions) &&
        (candidate.name.toLowerCase() === name ||
          candidate.aliases?.some((alias) => alias.toLowerCase() === name)),
    )
  }

  /** The command this session knows by that name, shortcut or alias. */
  function knownCommand(name: string): SlashCommand | undefined {
    const wanted = name.toLowerCase()
    return sessionCommands.find(
      (candidate) =>
        candidate.name.toLowerCase() === wanted ||
        slashShortcut(candidate.name) === wanted ||
        candidate.aliases?.some((alias) => alias.toLowerCase() === wanted),
    )
  }

  function queuedEditSubmission() {
    const promptId = editingQueuedPromptId
    // What the composer held when the save was asked for, and what is sent.
    // The draft is only cleared if it is still exactly this, so a newline
    // typed while the request was in flight is not thrown away.
    if (!selected || !promptId || queueActionId || uploadingFile || transcribing ||
      submissionsInFlight.current.has(sessionKey(selected)) || awaitsFile(sessionKey(selected))) {
      return false
    }
    const key = sessionKey(selected)
    const draft = composerDraftsRef.current[key]
    const history = composerHistoryRef.current[key]
    if (history && history.index < history.messages.length) {
      setError('Return to your queued rewrite before saving or sending a history preview.')
      return false
    }
    if (!draft || draft.queuedEdit?.promptId !== promptId) return false
    const submitted: ComposerContent = {
      text: draft.text,
      pastes: activeComposerPastes(draft.text, draft.pastes),
    }
    let content = expandComposerPastes(submitted.text, submitted.pastes)
    if (!content.trim()) return false
    if (selected.queuedDispatch || draft.queuedEdit.dispatchPending) {
      setError('Delivery is unconfirmed. Check the provider and resolve the queued dispatch before changing or resending it.')
      return false
    }
    if (content.trimStart().startsWith('/')) {
      content = content.trim()
      const name = content.slice(1).split(/\s+/, 1)[0]
      // A lone slash names nothing, and every single-word command has an empty
      // shortcut -- so it matched the first of them and would have run it.
      if (!name) {
        setError('That is not a command.')
        return false
      }
      // The queue is drained by the agent, so a command it does not have stops
      // the drain when it reaches it -- and everything behind it waits. The
      // ones this app answers are never the agent's; the rest are checked
      // against what this session actually offers, because a session that
      // advertises no commands at all, as Claude does, can run none of them.
      if (isWebOnlyCommand(content)) {
        setError(
          `/${name} is answered by this app rather than the agent, so it cannot wait in the queue. Cancel the edit and run it instead.`,
        )
        return false
      }
      // Only against this session's own list. While the new one is still
      // arriving the previous session's is what is on hand, and reading it as
      // though it described this session let a command only the other provider
      // has be saved into this queue -- where its drain stops on it.
      if (commandsKey !== sessionKey(selected)) {
        setError(
          'Still reading what this session can do. Try again in a moment.',
        )
        return false
      }
      const known = knownCommand(name)
      if (!known) {
        setError(
          `This session has no /${name}, so a message saved as one would stop the queue when it was reached.`,
        )
        return false
      }
      // Written out in full. A shortcut is something this app expands on its
      // way to the runtime, and the queue's own drain does not expand
      // anything -- so `/aa on` stored as typed reached the runtime as `/aa`,
      // which it has never heard of, and the message was consumed without
      // being carried out.
      if (name.toLowerCase() !== known.name.toLowerCase()) {
        content = `/${known.name}${content.slice(name.length + 1)}`
      }
    }
    const target = selected
    const savedKey = sessionKey(target)
    return {
      target,
      savedKey,
      promptId,
      submitted,
      content,
      attachments: attachmentsInContent(savedKey, submitted.text),
    }
  }

  async function saveQueuedPromptEdit(): Promise<boolean> {
    const submission = queuedEditSubmission()
    if (!submission) return false
    const {
      target,
      savedKey,
      promptId,
      submitted,
      content,
      attachments,
    } = submission
    if (!updateComposerDrafts([], (current) => ({ ...current }), true)) return false
    submissionsInFlight.current.add(savedKey)
    submissionAnchors.current.add(savedKey)
    setQueueActionId(promptId)
    setError(undefined)
    try {
      const result = await updateQueuedPrompt(
        target.computerId,
        target.id,
        promptId,
        content,
      )
      if (stillListed(result.session)) {
        applySession(result.session)
      }
      // Kept open when the writing moved on while the request was in flight:
      // the server has the text that was submitted, and the newer writing is
      // still here to be saved in its turn. Closing it left that writing as an
      // ordinary draft beside a message still queued.
      //
      // Read from the draft belonging to the session this was saved for. The
      // mounted textarea shows whatever session is open now, so switching away
      // during the request compared this rewrite against another session's
      // text -- which normally differs, leaving the marker set over an empty
      // composer and blocking every other edit.
      // Only what was actually saved, and only from the session it was saved
      // for. The composer stays writable while the request is in flight, so
      // clearing it regardless threw away anything typed meanwhile -- and
      // reading the live composer cleared the wrong session's draft when the
      // reader moved on before the answer came back.
      updateComposerDrafts([], (drafts) => {
        // Exactly what was submitted. Comparing trimmed values threw away a
        // newline typed while the request was in flight, which on a phone is
        // what Enter puts there.
        const current = drafts[savedKey]
        if (!current || current.queuedEdit?.promptId !== promptId) return drafts
        const durable = durableComposerDraft(savedKey, current)
        if (
          durable.text !== submitted.text ||
          JSON.stringify(durable.pastes) !== JSON.stringify(submitted.pastes)
        ) {
          return drafts
        }
        resetComposerHistory(savedKey)
        const { [savedKey]: _saved, ...rest } = drafts
        return rest
      })
      if (!composerDraftsRef.current[savedKey]) {
        retireAttachments(attachments)
      }
      return true
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      // It went out, or somebody took it off, while it was being rewritten.
      // Saying only "not found" leaves the reader wondering what became of
      // their text; it is still in the composer, and this says so.
      if (/not found/i.test(message)) {
        setError(
          'That message left the queue while you were editing it. Your text is still here.',
        )
        // The row on screen is stale, and edit mode is still pointing at an id
        // that is gone, so every later Save and Send would fail the same way.
        // The queue is read again, which retires the row and, through it, the
        // marker -- leaving the rewriting in the composer.
        try {
          const fresh = await getSession(target.computerId, target.id)
          if (stillListed(fresh)) {
            applySession(fresh)
          }
        } catch {
          // Left as it is. A re-read that failed says nothing about the
          // message, and letting the marker go on the strength of it detached
          // the rewrite from a message that may still be waiting.
          setError(message)
        }
        return false
      }
      setError(message)
      return false
    } finally {
      submissionsInFlight.current.delete(savedKey)
      submissionsInFlight.current.delete(followReplacementsRef.current(savedKey))
      submissionAnchors.current.delete(savedKey)
      submissionAnchors.current.delete(followReplacementsRef.current(savedKey))
      setQueueActionId(undefined)
    }
  }

  async function sendQueuedPromptEdit(): Promise<boolean> {
    const submission = queuedEditSubmission()
    if (!submission) return false
    const {
      target,
      savedKey,
      promptId,
      submitted,
      content,
      attachments,
    } = submission
    if (target.interruption || target.archivedAt) {
      setError('Reopen this session before sending its queued work.')
      return false
    }
    if (selectedProviderCapability?.supportsQueuedPromptDispatch !== true) {
      setError('Update the owning runtime before sending a queued edit immediately.')
      return false
    }
    const pending: ComposerSubmission = {
      ...submitted, id: newCollapsedPasteKey(), originKey: savedKey, queuedPromptId: promptId,
    }
    // Use the same atomic draft/receipt ownership as ordinary submissions.
    // New writing belongs to the now-empty editor, not to this request.
    if (!updateComposerDrafts([savedKey], (current) => ({
      ...current,
      [savedKey]: {
        text: '', pastes: [],
        queuedEdit: {
          promptId,
          dispatchPending: true,
          ...(composerDraftsRef.current[savedKey]?.queuedEdit?.attachmentIds
            ? {
                attachmentIds:
                  composerDraftsRef.current[savedKey]?.queuedEdit?.attachmentIds,
              }
            : {}),
        },
        pendingSubmission: pending,
      },
    }), true)) return false
    queuedDispatchInFlight.current.set(savedKey, promptId)
    submissionsInFlight.current.add(savedKey)
    submissionAnchors.current.add(savedKey)
    setQueueActionId(promptId)
    setError(undefined)
    const restore = (uncertain: boolean) => {
      const liveKey = followReplacementsRef.current(savedKey)
      updateComposerDrafts([liveKey], (current) => {
        const draft = current[liveKey]
        if (draft?.pendingSubmission?.id !== pending.id) return current
        return {
          ...current,
          [liveKey]: {
            ...recoverPendingComposerDraft(durableComposerDraft(liveKey, draft)),
            queuedEdit: {
              promptId,
              ...(uncertain ? { dispatchPending: true } : {}),
              ...(draft.queuedEdit?.attachmentIds
                ? { attachmentIds: draft.queuedEdit.attachmentIds }
                : {}),
            },
            deliveryUncertain: uncertain || undefined,
          },
        }
      })
    }
    try {
      interruptPrefetch()
      const result = await dispatchQueuedPrompt(target.computerId, target.id, promptId, content)
      if (!composerMounted.current) return result.outcome === 'sent'
      if (result.session && stillListed(result.session)) applySession(result.session)
      if (result.outcome === 'sent' ||
        (result.outcome === 'uncertain' && result.delivery === 'accepted')) {
        const liveKey = followReplacementsRef.current(savedKey)
        updateComposerDrafts([], (drafts) => {
          const draft = drafts[liveKey]
          if (draft?.pendingSubmission?.id !== pending.id) return drafts
          return {
            ...drafts,
            [liveKey]: {
              ...draft,
              pendingSubmission: { ...draft.pendingSubmission, accepted: true },
            },
          }
        })
        retireAttachments(attachments)
        if (result.outcome !== 'sent') setError(result.message || 'The provider accepted this work, but its queue receipt could not be saved. Do not resend it.')
        return true
      }
      restore(!(result.outcome === 'refused' && result.restored))
      setError(result.message || 'Delivery was not confirmed. Your rewrite is still here; do not resend without checking the provider.')
      return false
    } catch (caught) {
      if (!composerMounted.current) return false
      restore(!(caught && typeof caught === 'object' && Reflect.get(caught, 'uncertainDelivery') === false))
      setError(caught instanceof Error ? caught.message : String(caught))
      return false
    } finally {
      if (queuedDispatchInFlight.current.get(savedKey) === promptId) queuedDispatchInFlight.current.delete(savedKey)
      submissionsInFlight.current.delete(savedKey)
      submissionsInFlight.current.delete(followReplacementsRef.current(savedKey))
      submissionAnchors.current.delete(savedKey)
      submissionAnchors.current.delete(followReplacementsRef.current(savedKey))
      setQueueActionId(undefined)
    }
  }

  async function queueDragEnded(event: DragEndEvent) {
    const { active, over } = event
    if (!selected || !over || active.id === over.id || selectedRetained) {
      return
    }
    if (selected.queuedDispatch) {
      setError('Resolve the pending queued dispatch before changing its order.')
      return
    }
    // One drag at a time for a session, and the whole of it inside that lane:
    // the list it is worked out from, the order shown while it is in flight,
    // the request, and whatever is shown if it is refused. Reading the list
    // before waiting for the drag ahead meant working from an arrangement the
    // server had not accepted -- and then persisting it, or putting it back
    // when the recovery read failed.
    const lane = sessionKey(selected)
    let settle: () => void = () => {}
    const mine = new Promise<void>((resolve) => {
      settle = resolve
    })
    const ahead = reorderInFlight.current.get(lane)
    reorderInFlight.current.set(lane, mine)
    try {
      if (ahead) {
        await ahead.catch(() => undefined)
      }
      // Now that whatever was ahead has settled, this is the queue as it
      // actually stands.
      const target = sessionsRef.current.find(
        (candidate) => sessionKey(candidate) === lane,
      )
      const queue = target?.queuedPrompts
      if (!target || !queue) {
        return
      }
      const ids = queue.map((prompt) => `queued:${prompt.id}`)
      const from = ids.indexOf(String(active.id))
      const to = ids.indexOf(String(over.id))
      // Either end of the drag has gone: sent, removed, or moved by the drag
      // ahead of this one. There is no order to build from it.
      if (from < 0 || to < 0) {
        return
      }
      const next = [...queue]
      next.splice(to, 0, ...next.splice(from, 1))
      const order = next.map((prompt) => prompt.id)
      // Shown in the new order straight away: the drag is the answer, and
      // waiting for the round trip makes the list snap back under the pointer.
      applySession({ ...target, queuedPrompts: next })
      setError(undefined)
      try {
        const updated = await reorderQueuedPrompts(
          target.computerId,
          target.id,
          order,
        )
        if (stillListed(updated)) {
          applySession(updated)
        }
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : String(caught))
        // Asked for rather than assumed. The refusal usually means the queue
        // has moved on, so putting back the list as it was before the drag
        // would show work that is already gone, or hide work that has just
        // arrived.
        try {
          const fresh = await getSession(target.computerId, target.id)
          if (stillListed(fresh)) {
            applySession(fresh)
          }
        } catch {
          // Even the re-read failed, so the best available answer is the queue
          // as it stood when this drag began -- which, inside the lane, is an
          // order the server had accepted. Only if it is still a session at
          // all: put back after its removal has been seen, the snapshot
          // reappears as one nothing can act on and no later event will clear.
          if (stillListed(target)) {
            applySession(target)
          }
        }
      }
    } finally {
      settle()
      // Only while it is still this operation's. Deleting whatever is there
      // threw away a later drag's place in the lane, and the two then ran
      // together after all.
      if (reorderInFlight.current.get(lane) === mine) {
        reorderInFlight.current.delete(lane)
      }
    }
  }


  function sessionCommandNamed(commandName: string) {
    return sessionCommands.find(
      (candidate) =>
        candidate.name.toLowerCase() === commandName ||
        slashShortcut(candidate.name) === commandName ||
        candidate.aliases?.some(
          (alias) => alias.toLowerCase() === commandName,
        ),
    )
  }

  // How the message box reads the text it sends. `appLocal` is a command this
  // app answers itself, which is never handed to the session.
  function readSend(content: string, held = false) {
    const trimmedContent = content.trim()
    const isCommand = trimmedContent.startsWith('/')
    const commandName = isCommand ? trimmedContent.slice(1).split(/\s+/, 1)[0].toLowerCase() : ''
    const command = isCommand && !held ? sessionCommandNamed(commandName) : undefined
    const effectiveCommandName = command?.name || commandName
    const appLocal = Boolean(sessionResourceCommand(content)) ||
      Boolean(selectedSupportsSideQuestions && sideQuestionCommand(content)) ||
      Boolean(oracleCommand(content)) ||
      ['statusline', 'clear', 'restart'].includes(effectiveCommandName) ||
      (commandName === 'cwd' && !trimmedContent.slice(commandName.length + 1).trim())
    return { trimmedContent, isCommand, commandName, command, effectiveCommandName, appLocal }
  }

  // #1052: the message box holds the copy of the failure a queue is held by,
  // so the box's own Send is that answer: the session's draft (the one parked
  // behind a history preview) has text, is not a queued message being
  // rewritten, and carries the failure's token, current or one the hub says
  // it had before. The line reads only this.
  function boxHoldsFailure(session: ManagedSession | undefined): boolean {
    const failed = session?.failedPrompt
    if (!session || !failed) return false
    const key = sessionKey(session)
    const draft = composerDrafts[key]
    if (!draft || draft.queuedEdit) return false
    // #1142: its Send empties the box while it is on its way; it is still
    // the box's answer until it settles.
    if (answersFailure(draft.pendingSubmission?.acknowledgesFailure, failed)) return true
    if (!answersFailure(restoredDraftStamps.current[key], failed)) return false
    const history = composerHistoryRef.current[key]
    const text = history && history.index < history.messages.length ? history.draft : draft.text
    return Boolean(text.trim())
  }

  // #1052: answer the failure a queue waits behind, from its line. It is the
  // same answer as from another tab: it names the failure, so the hub refuses
  // it once somebody else has answered. Send again sends the original; the
  // line offers it only while the message box does not hold the copy. Neither
  // answer touches the box: when the failure goes, the box's own rule clears
  // or unbinds its copy. Focus moves only through the line's own report that
  // it went away holding focus; a refused answer moves nothing.
  async function answerQueueHold(action: QueueHoldAction, failedAt: string) {
    const target = selected
    const failed = target?.failedPrompt
    if (!target || failed?.failedAt !== failedAt || selectedRetained) return
    // An answer is a send: the message box waits for it, as it waits for its
    // own, or its Send would meet this failure's refusal and take its token.
    // Nothing else in the box matters to it, since it never touches the box.
    if (sending) return
    const key = sessionKey(target)
    setSending(true)
    setError(undefined)
    try {
      let updated: ManagedSession
      if (action === 'skip') {
        updated = await skipFailedPrompt(target.computerId, target.id, failedAt)
      } else {
        const content = failed.content
        const { isCommand, command, appLocal } = readSend(content)
        if (appLocal) {
          throw new Error('This message is a command for this app, not for the session. Run it from the message box.')
        }
        const sendOptions = terminalSendOptions({
          status: target.status,
          provider: target.provider,
          executionMode: target.executionMode,
          enqueue: target.status === 'running' && isCommand && !command?.allowDuringAgentExecution,
          appLocalCommand: false,
        })
        updated = await (isCommand
          ? executeCommand(target.computerId, target.id, { acknowledgesFailure: failedAt, command: content, ...sendOptions })
          : sendMessage(target.computerId, target.id, { acknowledgesFailure: failedAt, content, ...sendOptions }))
      }
      const current = currentSessionResponse(updated)
      if (stillListed(current)) setSessions((sessions) => upsertSession(sessions, current))
    } catch (caught) {
      // Said only over the session it was for; the reader may have moved on.
      if (selectedRef.current && sessionKey(selectedRef.current) === key) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      setSending(false)
    }
  }

  // #1170: the queue's own reorder, naming the Stop it lets go of, which the
  // hub refuses once a later Stop holds the queue again.
  async function releaseStoppedQueue(stoppedAt: string) {
    const target = selected
    if (!target?.queuedPrompts || selectedRetained || sending) return
    setSending(true)
    setError(undefined)
    try {
      const order = target.queuedPrompts.map((prompt) => prompt.id)
      const current = currentSessionResponse(await reorderQueuedPrompts(target.computerId, target.id, order, stoppedAt))
      if (stillListed(current)) setSessions((sessions) => upsertSession(sessions, current))
    } catch (caught) {
      if (selectedRef.current && sessionKey(selectedRef.current) === sessionKey(target)) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      setSending(false)
    }
  }

  // Focus the hold line no longer has, through an answer here or a change from
  // another window, goes where the fork strip sends it: to the message box on
  // a desktop with nothing to answer, otherwise to Session actions. Only while
  // it is still lost; focus the user has since put somewhere stays there.
  function refocusLostQueueHold() {
    const lost = () => {
      const active = document.activeElement
      return !active || active === document.body || !active.isConnected
    }
    window.requestAnimationFrame(() => {
      if (!lost()) return
      const current = selectedRef.current
      const waiting = current?.pendingUserInput || current?.pendingPermission
      if (desktopLayout && current && !waiting && focusComposer(sessionKey(current))) return
      focusSessionActions()
    })
  }

  async function manageQueuedPrompt(promptId: string, edit: boolean) {
    if (!selected || queueActionId || selectedRetained) {
      return
    }

    const target = selected
    const claim = target.queuedDispatch?.promptId === promptId ? target.queuedDispatch : undefined
    if (claim && !window.confirm(
      'This prompt may already have been delivered. Check the provider before discarding this queue item. Discarding will not resend it or cancel provider work.',
    )) return
    setQueueActionId(promptId)
    setError(undefined)
    try {
      const result = await removeQueuedPrompt(
        target.computerId,
        target.id,
        promptId,
        ...(claim ? [claim.attemptId] as const : []),
      )
      if (stillListed(result.session)) {
        setSessions((current) => upsertSession(current, result.session))
      }
      // Taken off deliberately, and acknowledged, so this is the one absence
      // that is not a drain's doing. The marker goes with it: left set while
      // the session was working, the banner offered to save into a message
      // that was not there and no other could be edited until it settled.
      const removedKey = sessionKey(target)
      forgetQueuedEdit(removedKey, promptId)
      if (edit) {
        replaceComposer(result.prompt.content)
        window.requestAnimationFrame(() => composerRef.current?.focus())
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setQueueActionId(undefined)
    }
  }

  function adoptConversationReplacement(
    target: ManagedSession,
    replacement: ManagedSession,
  ): string | undefined {
    const targetKey = sessionKey(target)
    const replacementKey = sessionKey(replacement)
    replacedInto.current.set(targetKey, replacementKey)
    const liveKey = followReplacementsRef.current(replacementKey)
    const liveIsGone = removedSessions.current.has(liveKey)
    adoptedReplacements.current.add(targetKey)
    const migratedAttachmentIds = new Set(
      (composerAttachmentsRef.current[targetKey] || []).map(
        (attachment) => attachment.id,
      ),
    )
    migrateSessionState(targetKey, liveKey)
    if (liveKey === replacementKey) {
      const pendingCleanup = pendingAttachmentReplacements.current.get(liveKey)
      pendingAttachmentReplacements.current.delete(liveKey)
      for (const id of pendingCleanup || []) {
        migratedAttachmentIds.add(id)
      }
      rebindAttachments(liveKey, replacement)
      if (!replacement.recovery && migratedAttachmentIds.size > 0) {
        discardAttachmentsById(migratedAttachmentIds)
      }
    }
    eventSequenceRef.current = nextSessionEventSequence()
    sessionEventSequenceRef.current.set(targetKey, eventSequenceRef.current)
    sessionEventSequenceRef.current.set(replacementKey, eventSequenceRef.current)
    const retire = (current: ManagedSession[]) => {
      const without = current.filter(
        (session) =>
          session.id !== target.id ||
          session.computerId !== target.computerId,
      )
      return liveKey === replacementKey && !liveIsGone
        ? upsertSession(without, replacement)
        : without
    }
    sessionsRef.current = retire(sessionsRef.current)
    setSessions(retire)
    if (!liveIsGone) {
      setSelectedKey((current) =>
        current === undefined ||
        current === targetKey ||
        current === replacementKey
          ? liveKey
          : current,
      )
    }
    return liveIsGone ? undefined : liveKey
  }

  /** Holds the list for a hidden session's replacement; the result lets go. */
  function holdHiddenReplacement(target: ManagedSession): () => void {
    if (!hiddenSessionKeys.has(sessionKey(target))) return () => {}
    const hold = {
      computerId: target.computerId,
      known: new Set(
        sessionsRef.current
          .filter((session) => session.computerId === target.computerId)
          .map(sessionKey),
      ),
    }
    setReplacementHolds((current) => [...current, hold])
    return () => {
      void syncSessionOrderRef.current().finally(() =>
        setReplacementHolds((current) => current.filter((entry) => entry !== hold)),
      )
    }
  }

  async function clearSelectedConversation(): Promise<string | undefined> {
    if (
      !selected ||
      clearing ||
      !window.confirm(
        `Clear the conversation in "${selected.title}"?\n\nThis removes Copilot context and Agentic Remote history but keeps the session open.`,
      )
    ) {
      return undefined
    }

    const target = selected
    const targetKey = sessionKey(target)
    clearingSessions.current.add(targetKey)
    const releaseHold = holdHiddenReplacement(target)
    setClearing(true)
    setError(undefined)
    try {
      const cleared = await clearConversation(target.computerId, target.id)
      discardAttachments(targetKey)
      return adoptConversationReplacement(target, cleared)
    } catch (caught) {
      if (
        removedSessions.current.has(targetKey) &&
        followReplacementsRef.current(targetKey) === targetKey
      ) {
        updateComposerDrafts([targetKey], (current) => {
          const { [targetKey]: _removed, ...remaining } = current
          return remaining
        })
      }
      setError(caught instanceof Error ? caught.message : String(caught))
      return sessionKey(target)
    } finally {
      // Released only once the replacement is known, so a removal arriving
      // first cannot discard the position on its way across.
      clearingSessions.current.delete(targetKey)
      releaseHold()
      setClearing(false)
    }
  }

  async function recoverSelectedConversation(): Promise<string | undefined> {
    if (
      !selected ||
      recovering ||
      !selectedCanRecover ||
      !window.confirm(
        `Recover the conversation in "${selected.title}"?\n\nA fresh provider conversation will be created. Old messages remain visible as read-only history, and a bounded text-only context brief will be sent first. Connection-specific tool state cannot be restored.`,
      )
    ) {
      return undefined
    }

    const target = selected
    const targetKey = sessionKey(target)
    clearingSessions.current.add(targetKey)
    const releaseHold = holdHiddenReplacement(target)
    setRecovering(true)
    setError(undefined)
    try {
      const recovered = await recoverConversation(
        target.computerId,
        target.id,
        selectedHasStaleInteraction
          ? 'stale-sdk-interaction'
          : target.status === 'error'
            ? 'provider-error'
            : 'manual',
      )
      const replacementKey = adoptConversationReplacement(target, recovered)
      if (recovered.status === 'error' && recovered.activity) {
        setError(recovered.activity)
      }
      return replacementKey
    } catch (caught) {
      if (
        removedSessions.current.has(targetKey) &&
        followReplacementsRef.current(targetKey) === targetKey
      ) {
        updateComposerDrafts([targetKey], (current) => {
          const { [targetKey]: _removed, ...remaining } = current
          return remaining
        })
      }
      setError(caught instanceof Error ? caught.message : String(caught))
      return sessionKey(target)
    } finally {
      clearingSessions.current.delete(targetKey)
      releaseHold()
      setRecovering(false)
    }
  }

  async function reopenInterruptedSession() {
    if (!selected || reopening) return
    const target = selected
    setReopening(true)
    setError(undefined)
    try {
      const updated = await activateSession(target.computerId, target.id)
      setSessions((current) => upsertSession(current, updated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setReopening(false)
    }
  }

  async function restartSelectedSession() {
    if (!selected || restarting) {
      return
    }
    const target = selected
    setRestarting(true)
    setError(undefined)
    try {
      const restarted = await restartSession(target.computerId, target.id)
      setSessions((current) => upsertSession(current, restarted))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setRestarting(false)
    }
  }

  async function moveSelectedSessionToTmux() {
    if (
      !selected ||
      movingToTmux ||
      selected.provider === 'claude' ||
      selected.executionMode !== 'sdk' ||
      selected.status !== 'idle' ||
      !window.confirm(
        `Move "${selected.title}" to tmux?\n\nThe Copilot SDK process will disconnect and the same session will resume in a tmux window.`,
      )
    ) {
      return
    }
    setMovingToTmux(true)
    setError(undefined)
    try {
      const migrated = await moveSessionToTmux(
        selected.computerId,
        selected.id,
      )
      setSessions((current) => upsertSession(current, migrated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setMovingToTmux(false)
    }
  }

  function selectCommand(command: SlashCommand) {
    setComposer(`/${command.name}${command.inputHint ? ' ' : ''}`)
    setSelectedCommandIndex(0)
  }

  function composerPasted(event: ReactClipboardEvent<HTMLTextAreaElement>) {
    // While dictating, a paste is plain typing beside the dictated words.
    if (!selectedKey || dictationHere) {
      return
    }
    const files = pastedFiles(event.clipboardData)
    if (files.length > 0) {
      event.preventDefault()
      if (!selected) {
        // An upload goes to a session's own storage, so it waits for one.
        setError(`${startingAttachmentReason}.`)
        return
      }
      void attachedFiles(files, selected, true)
      return
    }
    const content = event.clipboardData.getData('text/plain')
    if (!content) {
      return
    }
    const lineCount = pastedLineCount(content)
    const textarea = event.currentTarget
    const value = textarea.value
    const targetKey = followReplacementsRef.current(selectedKey)
    const start = textarea.selectionStart ?? value.length
    const end = textarea.selectionEnd ?? start
    const existing =
      composerDraftsRef.current[targetKey] || { text: value, pastes: [] }
    const from = composerTextPosition(existing.text, start)
    const to = composerTextPosition(existing.text, end)
    const touchesPaste = activeComposerPastes(
      existing.text, existing.pastes,
    ).some((paste) => {
      const pasteEnd = paste.start + collapsedPasteLabel(paste).length
      return from === to
        ? from > paste.start && from < pasteEnd
        : from < pasteEnd && to > paste.start
    })
    // Ordinary short pastes keep native undo. Capture their actual range so a
    // literal label inserted before an identical owned one cannot steal it.
    if (lineCount <= collapsedPasteLineThreshold && !touchesPaste) {
      rememberComposerEdit(textarea, 'insertFromPaste')
      return
    }
    event.preventDefault()
    const currentPastes = composerDrafts[targetKey]?.pastes || []
    const paste = lineCount > collapsedPasteLineThreshold ? {
      key: newCollapsedPasteKey(),
      id: Math.max(0, ...currentPastes.map((entry) => entry.id)) + 1,
      content,
      lineCount,
      start: 0,
    } : undefined
    let cursor = start
    updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey] || { text: value, pastes: [] }
      const edited = applyComposerEdit(
        existing,
        composerTextPosition(existing.text, start),
        composerTextPosition(existing.text, end),
        {
          text: paste ? collapsedPasteLabel(paste) : content,
          pastes: paste ? [paste] : [],
        },
      )
      cursor = edited.cursor
      return writeComposerContent(current, targetKey, edited.content)
    })
    focusComposer(targetKey, cursor)
  }

  function insertComposerNewline() {
    if (!selectedKey) {
      return
    }
    const textarea = composerRef.current
    const start = textarea?.selectionStart ?? composer.length
    const cursor = replaceComposerRange(start, textarea?.selectionEnd ?? start, '\n')
    focusComposer(followReplacementsRef.current(selectedKey), cursor)
  }

  /** Replaces part of what the message box shows; answers where in the draft the new text ends. */
  function replaceComposerRange(start: number, end: number, text: string): number | undefined {
    if (!selectedKey) {
      return
    }
    const targetKey = followReplacementsRef.current(selectedKey)
    let cursor = start + text.length
    updateComposerDrafts([targetKey], (current) => {
      const existing = current[targetKey] || { text: '', pastes: [] }
      const edited = applyComposerEdit(
        existing,
        composerTextPosition(existing.text, start),
        composerTextPosition(existing.text, end),
        { text, pastes: [] },
      )
      cursor = edited.cursor
      return writeComposerContent(current, targetKey, edited.content)
    })
    return cursor
  }

  function composerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Safari's Enter that ends a composition says so only by its key code.
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return
    }
    if (mentions.keyDown(event)) return
    if (dictationHere) {
      // Enter, or Ctrl/⌘+Enter, stops listening, and the final words are then
      // sent, or queued; nothing else of the composer's keys applies, since the
      // message history would replace the words.
      if (event.key === 'Enter' &&
          (event.metaKey || event.ctrlKey || (!event.shiftKey && !phoneEnterCreatesNewline()))) {
        event.preventDefault()
        // A queued message being rewritten is saved back in place, as Enter
        // does without dictation.
        if (editingQueuedPromptId && !event.metaKey && !event.ctrlKey) sendAfterDictation('save-edit')
        else void submitMessage(event.metaKey || event.ctrlKey)
      }
      return
    }
    // The menu is what Escape is about while it is open -- it sits over the
    // composer, and over the rewriting too, so it is put away first.
    if (event.key === 'Escape' && showCommandMenu) {
      event.preventDefault()
      setCommandMenuDismissed(true)
      return
    }
    if (editingQueuedPromptId) {
      // Rewriting a message that is already waiting. Enter puts the change
      // back where it came from rather than sending it, because the reader
      // queued it on purpose.
      if (event.key === 'Escape') {
        event.preventDefault()
        cancelQueuedPromptEdit()
        return
      }
      if (event.key === 'Enter' && !event.shiftKey && !phoneEnterCreatesNewline()) {
        event.preventDefault()
        void saveQueuedPromptEdit()
        return
      }
    }
    if (!event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key.length === 1) {
        rememberComposerEdit(event.currentTarget, 'insertText')
      } else if (event.key === 'Backspace') {
        rememberComposerEdit(event.currentTarget, 'deleteContentBackward')
      } else if (event.key === 'Delete') {
        rememberComposerEdit(event.currentTarget, 'deleteContentForward')
      }
    }
    if (event.key === 'ArrowDown' && showCommandMenu) {
      event.preventDefault()
      setSelectedCommandIndex(
        (current) => (current + 1) % commandSuggestions.length,
      )
      return
    }
    if (event.key === 'ArrowUp' && showCommandMenu) {
      event.preventDefault()
      setSelectedCommandIndex(
        (current) =>
          (current - 1 + commandSuggestions.length) %
          commandSuggestions.length,
      )
      return
    }
    if (
      event.key === 'ArrowUp' &&
      !showCommandMenu &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      navigateMessageHistory(-1)
    ) {
      event.preventDefault()
      return
    }
    if (
      event.key === 'ArrowDown' &&
      !showCommandMenu &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      navigateMessageHistory(1)
    ) {
      event.preventDefault()
      return
    }
    const selectedSuggestion =
      commandSuggestions[
        Math.min(selectedCommandIndex, commandSuggestions.length - 1)
      ]
    const exactCommand = Boolean(sessionResourceCommand(composer)) ||
      (selectedSuggestion && composer === `/${selectedSuggestion.name}`)
    if (
      (event.key === 'Tab' ||
        (event.key === 'Enter' && !exactCommand)) &&
      selectedSuggestion &&
      !/\s/.test(composer.slice(1))
    ) {
      event.preventDefault()
      selectCommand(selectedSuggestion)
      return
    }
    if (event.key !== 'Enter') {
      return
    }
    if (event.metaKey || event.ctrlKey) {
      event.preventDefault()
      void submitMessage(true)
      return
    }
    if (phoneEnterCreatesNewline()) {
      event.preventDefault()
      insertComposerNewline()
      return
    }
    if (!event.shiftKey) {
      event.preventDefault()
      void submitMessage()
    }
  }

  function appKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== 'ArrowUp' ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      hasBlockingUi ||
      // The bar is asking aside; recalling a message would write into the
      // session draft it is keeping out of sight.
      askingAside || dictationHere ||
      isEditableTarget(event.target) ||
      sortableDragActiveRef.current
    ) {
      return
    }
    const target = event.target
    if (
      target instanceof Element &&
      target.closest(
        '[role="dialog"], .side-panel, .reader-resizer, .composer, .side-thread, .user-input-card, .permission-card, .drag-handle, .knowledge-panel, .sidebar-knowledge, .session-actions, .mermaid-viewer__canvas',
      )
    ) {
      return
    }
    if (navigateMessageHistory(-1, true)) {
      event.preventDefault()
      setSidebarOpen(false)
    }
  }

  async function replyToPermission(optionId: string) {
    const permission = selected?.pendingPermission
    if (!selected || !permission) return false

    setPermissionBusy(true)
    setError(undefined)
    try {
      // The card's Stop holds the queue too (#1170); as a reply to that card,
      // it can never stop a newer turn.
      const updated = await replyPermission(
        selected.computerId,
        selected.id,
        permission.requestId,
        optionId === 'terminal:stop' ? { optionId, hold: true } : { optionId },
      )
      setSessions((current) => upsertSession(current, updated))
      return updated.pendingPermission?.requestId !== permission.requestId
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
      return false
    } finally {
      setPermissionBusy(false)
    }
  }

  async function answerUserInput(input: UserInputReplyInput) {
    if (!selected?.pendingUserInput || userInputBusy) {
      return
    }
    setUserInputBusy(true)
    setError(undefined)
    try {
      const updated = await replyUserInput(
        selected.computerId,
        selected.id,
        selected.pendingUserInput.requestId,
        input,
      )
      setSessions((current) => upsertSession(current, updated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setUserInputBusy(false)
    }
  }

  async function stopSelectedSession() {
    if (!selected || cancelling) {
      return
    }
    setCancelling(true)
    setError(undefined)
    try {
      // This page offers the held queue's line, so its Stop holds the queue (#1170).
      await cancelSession(selected.computerId, selected.id, { hold: true })
      const updated = await getSession(selected.computerId, selected.id)
      setSessions((current) => upsertSession(current, updated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setCancelling(false)
    }
  }

  /** Whether the session's computer keeps a closed session to reopen. */
  function keepsClosedSessions(session: ManagedSession): boolean {
    return computers.find((computer) => computer.id === session.computerId)?.providers?.some(
      (provider) => provider.supportsRecoverableClose === true,
    ) === true
  }

  /** Asks how to close a session: to reopen later, or for good. */
  function requestSessionClose(session?: ManagedSession) {
    const target = session || selected
    if (!target || closingSessionsRef.current.has(sessionKey(target))) {
      return
    }
    setCloseRequest(target)
  }

  async function closeSelectedSession(target: ManagedSession, permanently: boolean) {
    const closedKey = sessionKey(target)
    if (closingSessionsRef.current.has(closedKey)) {
      return
    }
    closingSessionsRef.current.add(closedKey)
    setClosingSessions(new Set(closingSessionsRef.current))
    setError(undefined)
    try {
      if (permanently) {
        await deleteSession(target.computerId, target.id)
        closedSessionKeys.current.delete(closedKey)
      } else {
        const closed = await closeSession(target.computerId, target.id)
        const startedAt = sessionResponseStartedAt(closed)
        // Announced again after this close left, and not removed since: it
        // was reopened, here or elsewhere, and is open now.
        if (
          startedAt !== undefined &&
          (sessionEventSequenceRef.current.get(closedKey) || 0) > startedAt &&
          !removedSessions.current.has(closedKey)
        ) {
          return
        }
        recentlyClosed.remember(closed)
        closedSessionKeys.current.add(closedKey)
      }
      removedSessions.current.add(closedKey)
      claimTombstone(closedKey)
      forgetAttachments(closedKey)
      updateComposerDrafts([closedKey], (current) => {
        const { [closedKey]: _removed, ...remaining } = current
        return remaining
      })
      forgetRestoredDraft(closedKey)
      declinedFailures.current.delete(closedKey)
      storeDeclinedFailure(closedKey)
      handledFailures.current.delete(closedKey)
      unshownFailures.current.delete(closedKey)
      // Drafts are cleared for a closed session, and so is everything the
      // knowledge panel remembered about it.
      forgetKnowledgeSession(closedKey)
      setSideQuestions(withoutSideQuestions((key) => key === closedKey))
      // The list and the selection may both have moved on while the delete was
      // in flight, so the removal applies to what is current now.
      const withoutClosed = (current: ManagedSession[]) =>
        current.filter((session) => sessionKey(session) !== closedKey)
      const remaining = withoutClosed(sessionsRef.current)
      sessionsRef.current = remaining
      setSessions(withoutClosed)
      // Only a reader still on the closed session is moved, and never onto
      // another session that is closing too; with none left, nothing is
      // selected. One who picked another session while it closed stays where
      // they chose.
      const next = fallbackSessionKey(remaining, closingSessionsRef.current)
      setSelectedKey((current) =>
        current === closedKey ? next : current,
      )
    } catch (caught) {
      if (sessionKey(target) !== selectedKey) {
        selectSession(target, false)
      } else {
        setSidebarOpen(false)
      }
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      closingSessionsRef.current.delete(closedKey)
      setClosingSessions(new Set(closingSessionsRef.current))
    }
  }

  function openRecentlyClosed() {
    setRecentlyClosedOpen(true)
    void recentlyClosed.refresh()
  }

  async function reopenClosedSession(session: ManagedSession) {
    const opened = await activateSession(session.computerId, session.id)
    const key = sessionKey(opened)
    closedSessionKeys.current.delete(key)
    removedSessions.current.delete(key)
    recentlyClosed.forget(key)
    setRecentlyClosedOpen(false)
    sessionReopened(opened)
  }

  async function deleteClosedSession(session: ManagedSession) {
    await deleteSession(session.computerId, session.id)
    closedSessionKeys.current.delete(sessionKey(session))
    recentlyClosed.forget(sessionKey(session))
  }

  async function applyPwaUpdate() {
    if (!updateRegistration || updatingApp) {
      return
    }
    setUpdatingApp(true)
    setError(undefined)
    try {
      await activatePwaUpdate()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
      setUpdatingApp(false)
    }
  }

  async function toggleSelectedSessionMute() {
    if (!selected || mutingSession) {
      return
    }
    setMutingSession(true)
    setError(undefined)
    try {
      const settings = await setSessionNotificationsMuted(
        selected.computerId,
        selected.id,
        !selectedNotificationsMuted,
      )
      recordMuteChange(sessionKey(selected))
      setMutedSessions(settings.mutedSessions)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setMutingSession(false)
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id)
    const overId = event.over ? String(event.over.id) : ''
    if (!overId || activeId === overId) {
      return
    }
    if (activeId.startsWith('computer:') && overId.startsWith('computer:')) {
      const activeComputer = activeId.slice('computer:'.length)
      const overComputer = overId.slice('computer:'.length)
      const from = computerOrder.indexOf(activeComputer)
      const to = computerOrder.indexOf(overComputer)
      if (from < 0 || to < 0) return
      saveSetting('computerOrder', arrayMove(computerOrder, from, to))
      return
    }
    if (!activeId.startsWith('session:')) {
      return
    }
    if (sessionSort !== 'custom') {
      setError('Choose Custom order before rearranging sessions.')
      return
    }
    if (navigationView.reorderDisabled) {
      setError('Clear session search and choose All before rearranging sessions.')
      return
    }
    const activeKey = activeId.slice('session:'.length)
    const activeSession = sessions.find(
      (session) => sessionKey(session) === activeKey,
    )
    if (!activeSession) return
    const overKey = overId.startsWith('session:') ? overId.slice('session:'.length) : undefined
    if (overKey) {
      const section = navigationView.categories.find(({ sessions }) =>
        sessions.some((session) => sessionKey(session) === activeKey)) ??
        navigationView.groups.find(({ computer }) => computer.id === activeSession.computerId)
      if (section && (
        forkAncestorOf(section.sessions, activeKey, overKey) ||
        forkAncestorOf(section.sessions, overKey, activeKey)
      )) return
    }
    if (dropSessionInCategory(event, activeSession)) {
      return
    }
    if (!overKey) {
      return
    }
    const overSession = sessions.find(
      (session) => sessionKey(session) === overKey,
    )
    if (
      !overSession ||
      activeSession.computerId !== overSession.computerId
    ) {
      return
    }
    const order = sessionOrder[activeSession.computerId] || []
    const from = order.indexOf(activeKey)
    const to = order.indexOf(overKey)
    if (from < 0 || to < 0) return
    const computerId = activeSession.computerId
    // Each listed session carries the hidden sessions after it that the list
    // leaves out, so they stay where they were relative to it.
    const lane = reorderSessionLaneWithHiddenFollowers(
      order,
      activeKey,
      overKey,
      new Set(
        navigationView.groups
          .find((group) => group.computer.id === computerId)
          ?.sessions.map(sessionKey),
      ),
    )
    // Move it now so the drag lands where it was dropped, but keep what the
    // hub last acknowledged: if the write fails the list has to go back, not
    // sit in a position no other device will ever agree with.
    const acknowledgedRevision = sessionOrderRevisionRef.current
    setSessionOrder({ ...sessionOrderRef.current, [computerId]: lane })
    void (async () => {
      try {
        applySessionOrderSnapshot(await saveSessionOrderLane(computerId, lane))
      } catch (caught) {
        // Another client's update, or a later drag, may have been acknowledged
        // while this was in flight. Undoing to the order captured before the
        // drag would throw that away, so only this attempt is withdrawn.
        if (sessionOrderRevisionRef.current === acknowledgedRevision) {
          setSessionOrder(acknowledgedSessionOrderRef.current)
        }
        // The hub refuses a lane arranged from a view that has moved on, so
        // the list is fetched again rather than left disagreeing with it.
        void syncSessionOrderRef.current()
        setSidebarOpen(false)
        setError(
          `Could not save the session order: ${
            caught instanceof Error ? caught.message : String(caught)
          }`,
        )
      }
    })()
  }

  /** Says `message` to a screen reader, clearing it first so a repeat is said again. */
  function announceCategory(message: string) {
    setCategoryAnnouncement('')
    window.setTimeout(() => setCategoryAnnouncement(message), 100)
  }

  /** Shows a category change at once and sends it; `done` is announced once the hub commits it. */
  function changeCategories(
    change: SessionCategoryChange,
    failure: string,
    done: string,
    keyboard?: KeyboardMoveSettlement,
  ) {
    void sessionCategories.change(change, failure, keyboard?.report).then((committed) => {
      if (committed) {
        announceCategory(done)
        setRefusedCategoryMove(undefined)
      }
      keyboard?.settled(committed)
    })
  }

  /** Why the categories as shown cannot take a change, if they cannot. */
  function categoryRefusal(change: SessionCategoryChange): string | undefined {
    try {
      applySessionCategoryChange(sessionCategories.categories, change)
      return undefined
    } catch (caught) {
      return caught instanceof Error ? caught.message : String(caught)
    }
  }

  /** Makes a category, moving `members` into it; answers why it cannot be made, if it cannot. */
  function createSessionCategory(name: string, members: string[] = []): string | undefined {
    const change: SessionCategoryChange = {
      type: 'create',
      id: newSessionCategoryId(),
      name,
      ...(members.length > 0 ? { sessions: members } : {}),
    }
    const refused = categoryRefusal(change)
    if (refused) return refused
    const named = sessionCategoryName(name)
    setCategoryDialog(undefined)
    changeCategories(change, `Could not create ${named}`, members.length > 0
      ? `Created ${named} and moved the session into it`
      : `Created ${named}`)
    return undefined
  }

  function renameSessionCategory(categoryId: string, name: string): string | undefined {
    const change: SessionCategoryChange = { type: 'update', categoryId, name }
    const refused = categoryRefusal(change)
    if (refused) return refused
    const before = sessionCategories.categories.find((category) => category.id === categoryId)?.name
    setCategoryDialog(undefined)
    changeCategories(
      change,
      `Could not rename ${before ?? 'the category'}`,
      `Renamed ${before ?? 'the category'} to ${sessionCategoryName(name)}`,
    )
    return undefined
  }

  /**
   * Starts a session where a category's latest work happens, on that
   * session's computer and in its folder, as New session would with its
   * defaults, and puts it in the category once it exists.
   */
  function startSessionInCategory(categoryId: string) {
    const category = sessionCategories.categories.find((entry) => entry.id === categoryId)
    const section = navigationView.categories.find((entry) => entry.category.id === categoryId)
    if (!category || !section) return
    const target = categoryNewSession(section.latest, new Map(computers.map((entry) => [entry.id, entry])))
    if ('unavailable' in target) return
    const { computer, cwd } = target
    const provider = DEFAULT_SESSION_PROVIDER
    const terminalBacked = newSessionBackend !== 'sdk' &&
      computerProviders(computer).find((entry) => entry.id === provider)?.terminalBacked === true
    const runtime = defaultRuntimes[provider]
    startSessionCreation(
      {
        computerId: computer.id,
        cwd,
        executionMode: terminalBacked ? 'tmux' : 'sdk',
        provider,
        lifecycleGeneration: computer.lifecycleGeneration,
      },
      async ({ launchId, expectedLifecycleGeneration, assertPairingCurrent }) => {
        // As in New session, a configured model is checked against the ones
        // the provider offers on that computer.
        const models = runtime.model.trim()
          ? (await getProviderRuntimeOptions(computer.id, provider)).models
          : undefined
        assertPairingCurrent()
        const pairingArgument: [generation?: string] = expectedLifecycleGeneration === undefined ? [] : [expectedLifecycleGeneration]
        return createSession(computer.id, {
          cwd,
          provider,
          terminalBacked,
          allowAllPermissions: true,
          ...newSessionRuntimeInput(runtime, models),
          ...(launchId ? { launchId } : {}),
        }, ...pairingArgument)
      },
      (session) => changeCategories(
        { type: 'move', sessions: [sessionKey(session)], categoryId },
        `Could not put ${session.title} in ${category.name}`,
        `Started ${session.title} in ${category.name}`,
      ),
    )
  }

  /**
   * A dragged session dropped on a category, on one of a category's sessions,
   * or, from a category, back under its own computer, where it takes the place
   * it kept there. Answers whether the drop was about categories at all: an
   * ordinary reorder under a computer is not.
   */
  /**
   * A row moved by keyboard between a category and its computer is drawn
   * anew there, and the focus falls to the page. Give it back to the row's
   * handle, or to the category's header when the category shows only counts.
   */
  function keepKeyboardOnMovedRow(key: string, categoryId?: string) {
    let frames = 0
    const check = () => {
      // Let go as soon as the user goes elsewhere, a press on blank space included.
      if (keyboardMovedKeyRef.current !== key) return
      const focused = document.activeElement
      if (focused && focused !== document.body && focused.isConnected) {
        if (++frames < 30) requestAnimationFrame(check)
        return
      }
      const handle = document.querySelector<HTMLElement>(`[data-session-handle="${CSS.escape(key)}"]`)
      const header = categoryId
        ? document.querySelector<HTMLElement>(`[data-category-toggle="${CSS.escape(categoryId)}"]`)
        : null
      const target = handle ?? header
      if (!target) return
      movingKeyboardFocusRef.current = true
      try {
        target.focus()
      } finally {
        movingKeyboardFocusRef.current = false
      }
    }
    requestAnimationFrame(check)
  }

  /**
   * How a move made with the keyboard ends. Refused, it is reported in a notice,
   * the list staying open, and the row goes back where it was and stays in
   * sight there with the focus, unless the user has gone elsewhere since.
   */
  function keyboardMoveSettlement(key: string, categoryId: string | undefined): KeyboardMoveSettlement {
    return {
      // The move's own lapsed sign-in is for its notice to say, now and once
      // signed in again; the hub's own refusal is said whenever it comes.
      report: (message, cause) => {
        if (!(cause instanceof HubSignInExpiredError)) setRefusedCategoryMove({ message, key, categoryId })
      },
      settled: (committed) => {
        if (committed || keyboardMovedKeyRef.current !== key) return
        // Still with the move, the focus is in its row, or on the header a
        // counts-only category gave it instead, which it leaves.
        const focused = document.activeElement
        if (focused instanceof HTMLElement && focused !== document.body &&
          !focused.closest(`[data-session-row="${CSS.escape(key)}"]`)) focused.blur()
        keepKeyboardOnMovedRow(key, categoryId)
      },
    }
  }

  /** Whether an element is on screen to take the focus now. */
  function onScreen(element: HTMLElement | null): element is HTMLElement {
    return Boolean(element?.isConnected && element.getClientRects().length && !element.matches(':disabled') &&
      !element.closest('[inert]') &&
      !(drawerIsOverlay() && element.closest('.sidebar:not(.sidebar--open)')) &&
      getComputedStyle(element).visibility === 'visible')
  }

  /**
   * Its Dismiss goes with the notice, so the focus goes to the row, its
   * category, the list's Clear filters when a search or filter hides them, its
   * chosen filter when something else does, or else what opens the list,
   * whichever is on screen and takes it.
   */
  function dismissCategoryRefusal() {
    const refused = refusedCategoryMove
    setRefusedCategoryMove(undefined)
    if (!refused) return
    ;[
      document.querySelector<HTMLElement>(`[data-session-handle="${CSS.escape(refused.key)}"]`),
      refused.categoryId
        ? document.querySelector<HTMLElement>(`[data-category-toggle="${CSS.escape(refused.categoryId)}"]`)
        : null,
      document.querySelector<HTMLElement>('.session-list__results button'),
      document.querySelector<HTMLElement>('.session-filters [aria-pressed="true"]'),
      phoneSessionsButtonRef.current,
      openSessionsButtonRef.current,
      document.querySelector<HTMLElement>('.shell-rail__entry[title="Sessions"]'),
    ].find(onScreen)?.focus()
  }

  function dropSessionInCategory(event: DragEndEvent, dragged: ManagedSession): boolean {
    const overId = String(event.over?.id ?? '')
    const draggedKey = sessionKey(dragged)
    const categories = sessionCategories.categories
    const from = sessionCategoryOf(categories, draggedKey)
    const overKey = overId.startsWith('session:') ? overId.slice('session:'.length) : undefined
    const target = overId.startsWith('category:')
      ? categories.find((category) => `category:${category.id}` === overId)
      : overKey ? sessionCategoryOf(categories, overKey) : undefined
    if (target) {
      const rest = target.sessions.filter((key) => key !== draggedKey)
      const at = overKey ? rest.indexOf(overKey) : -1
      // Dropped on its own category's header: it is already there.
      if (from?.id === target.id && at < 0) return true
      let index: number | undefined
      if (at >= 0 && from?.id === target.id) {
        // As a reorder under a computer: it takes the place it was dropped on.
        index = target.sessions.indexOf(draggedKey) < target.sessions.indexOf(overKey!) ? at + 1 : at
      } else if (at >= 0) {
        // From elsewhere: before or after the session, by the half it was dropped on.
        const dropped = event.active.rect.current.translated
        const over = event.over?.rect
        index = dropped && over && dropped.top + dropped.height / 2 > over.top + over.height / 2 ? at + 1 : at
      }
      const keyboard = event.activatorEvent instanceof KeyboardEvent
      // A pointer moving the row to another category counts it there, as it always has.
      if (!keyboard && from?.id !== target.id) setKeyboardMovedKey(undefined)
      const where = from?.id === target.id ? 'within' : 'to'
      changeCategories(
        { type: 'move', sessions: [draggedKey], categoryId: target.id, ...(index === undefined ? {} : { index }) },
        `Could not move ${dragged.title} ${where} ${target.name}`,
        `Moved ${dragged.title} ${where} ${target.name}`,
        keyboard ? keyboardMoveSettlement(draggedKey, from?.id) : undefined,
      )
      if (keyboard) {
        setKeyboardMovedKey(draggedKey)
        keepKeyboardOnMovedRow(draggedKey, target.id)
      }
      return true
    }
    if (!from) return false
    const overComputer = overId.startsWith('computer:')
      ? overId.slice('computer:'.length)
      : sessions.find((session) => sessionKey(session) === overKey)?.computerId
    if (overComputer === dragged.computerId) {
      const keyboard = event.activatorEvent instanceof KeyboardEvent
      setKeyboardMovedKey(keyboard ? draggedKey : undefined)
      changeCategories(
        { type: 'move', sessions: [draggedKey], categoryId: null },
        `Could not take ${dragged.title} out of ${from.name}`,
        `Moved ${dragged.title} out of ${from.name}`,
        keyboard ? keyboardMoveSettlement(draggedKey, from.id) : undefined,
      )
      if (keyboard) keepKeyboardOnMovedRow(draggedKey)
    }
    return true
  }

  const categoryActions: SessionCategoryActions | undefined = sessionCategories.available ? {
    onToggleCategory: (categoryId, collapsed) => {
      const category = sessionCategories.categories.find((entry) => entry.id === categoryId)
      if (!category) return
      changeCategories(
        { type: 'update', categoryId, collapsed },
        `Could not ${collapsed ? 'close' : 'open'} ${category.name}`,
        `${collapsed ? 'Closed' : 'Opened'} ${category.name}`,
      )
    },
    onMarkCategoryRead: (categoryId) => {
      const category = sessionCategories.categories.find((entry) => entry.id === categoryId)
      const members = categorizedSessions.find((entry) => entry.category.id === categoryId)?.sessions ?? []
      const unread = members.filter((session) => listedUnreadKeys.has(sessionKey(session)))
      void Promise.all(unread.map((session) => changeSessionUnread(session, false, true))).then((saved) => {
        if (category && saved.length > 0 && saved.every(Boolean)) {
          announceCategory(`Marked ${unread.length} session${unread.length === 1 ? '' : 's'} in ${category.name} as read`)
        }
      })
    },
    onRenameCategory: (categoryId) => setCategoryDialog({ kind: 'rename', categoryId }),
    onMoveCategory: (categoryId, direction) => {
      const index = sessionCategories.categories.findIndex((entry) => entry.id === categoryId)
      const category = sessionCategories.categories[index]
      if (!category) return
      changeCategories(
        { type: 'update', categoryId, index: index + direction },
        `Could not move ${category.name}`,
        `Moved ${category.name} ${direction < 0 ? 'up' : 'down'}`,
      )
    },
    onDeleteCategory: (categoryId) => setCategoryDialog({ kind: 'delete', categoryId }),
    onNewCategory: () => setCategoryDialog({ kind: 'create' }),
    onNewSessionInCategory: (categoryId) => void startSessionInCategory(categoryId),
  } : undefined

  function changeSessionSort(sort: SessionSort) {
    saveSetting('sessionSort', sort)
  }

  function changeShowHiddenSessions(showHidden: boolean) {
    if (savingHiddenVisibilityRef.current || showHidden === showHiddenSessions) return
    savingHiddenVisibilityRef.current = true
    setSavingHiddenVisibility(true)
    void (async () => {
      try {
        applySessionOrderSnapshot(await saveHiddenSessionVisibility(showHidden))
      } catch (caught) {
        void syncSessionOrderRef.current()
        setError(
          `Could not save hidden-session visibility: ${
            caught instanceof Error ? caught.message : String(caught)
          }`,
        )
      } finally {
        savingHiddenVisibilityRef.current = false
        setSavingHiddenVisibility(false)
      }
    })()
  }

  // Selection, draft, and reading position stay put: a hidden session is
  // still open and still reachable by address or from Oracle.
  function toggleSessionHidden(session: ManagedSession) {
    const key = sessionKey(session)
    if (hidingSessionsRef.current.has(key)) return
    const hide = !hiddenSessionKeys.has(key)
    hidingSessionsRef.current.add(key)
    setHidingSessions(new Set(hidingSessionsRef.current))
    void (async () => {
      try {
        applySessionOrderSnapshot(await saveSessionHidden(session.computerId, session.id, hide))
      } catch (caught) {
        void syncSessionOrderRef.current()
        // The report is in the conversation, which a phone's drawer covers.
        setSidebarOpen(false)
        setError(
          `Could not ${hide ? 'hide' : 'show'} ${session.title} ${
            hide ? 'from' : 'in'
          } the list: ${caught instanceof Error ? caught.message : String(caught)}`,
        )
      } finally {
        hidingSessionsRef.current.delete(key)
        setHidingSessions(new Set(hidingSessionsRef.current))
      }
    })()
  }

  // Shown at once; a refusal puts back what the hub last committed. Only a
  // change you asked for reports one: a read that fails on its own just
  // leaves the session unread.
  /** Answers whether the hub took the change; one already on its way is not sent again. */
  function changeSessionUnread(
    session: ManagedSession, unread: boolean, requested: boolean, onSaved?: () => void,
  ): Promise<boolean> {
    const key = sessionKey(session)
    if (unreadSavesRef.current.has(key)) return Promise.resolve(false)
    unreadSavesRef.current.set(key, unread)
    setUnreadSaves(new Map(unreadSavesRef.current))
    return (async () => {
      try {
        applySessionOrderSnapshot(await saveSessionUnread(session.computerId, session.id, unread))
        onSaved?.()
        return true
      } catch (caught) {
        void syncSessionOrderRef.current()
        if (requested) {
          // The report is in the conversation, which a phone's drawer covers.
          setSidebarOpen(false)
          setError(
            `Could not mark ${session.title} as ${unread ? 'unread' : 'read'}: ${
              caught instanceof Error ? caught.message : String(caught)
            }`,
          )
        } else {
          console.warn('Unable to mark the open session read:', caught)
        }
        return false
      } finally {
        unreadSavesRef.current.delete(key)
        setUnreadSaves(new Map(unreadSavesRef.current))
        settleReadIntentRef.current()
      }
    })()
  }

  function toggleSessionUnread(session: ManagedSession) {
    const key = sessionKey(session)
    if (unreadSavesRef.current.has(key)) return
    const unread = !unreadSessionKeysRef.current.has(key)
    if (readIntentRef.current?.key === key) readIntentRef.current = undefined
    // Marked unread while open, it stays so until you open it again or come
    // back to the app; reading it straight away would undo the choice.
    if (unread && key === selectedKey) unreadHoldRef.current = key
    else if (unreadHoldRef.current === key) unreadHoldRef.current = undefined
    changeSessionUnread(session, unread, true)
  }

  function readSessionLater(session: ManagedSession) {
    const key = sessionKey(session)
    if (!canReadLater(session) || unreadSavesRef.current.has(key)) return
    const request = Symbol()
    readLaterRequestRef.current = request
    if (readIntentRef.current?.key === key) readIntentRef.current = undefined
    void changeSessionUnread(session, true, true, () => {
      if (readLaterRequestRef.current !== request || selectedKeyStateRef.current !== key ||
        !canReadLater(selectedRef.current)) return
      // Release the reader before the save settles a turn-end or visibility read.
      historyIntentRef.current = 'push'
      showReadLaterList()
      const category = sessionCategoryOf(sessionCategoryListRef.current, key)
      setReadLaterReveal(unreadSessionKeysRef.current.has(key) ? {
        key,
        hidden: acknowledgedHiddenKeysRef.current.has(key),
        categoryId: category?.id,
        categoryCollapsed: category?.collapsed,
      } : undefined)
      readLaterFocusRef.current = key
    }).then(() => {
      if (readLaterRequestRef.current === request) readLaterRequestRef.current = undefined
    })
  }

  useEffect(() => {
    const key = readLaterFocusRef.current
    const sidebar = sidebarRef.current
    if (!uiV2 || !key || selectedKey || modalOpen || settingsOpen || sidebarView !== 'sessions' || !sidebar || sidebar.inert ||
      (v2Phone && (!sidebarOpen || phoneOracleOpen))) return
    const target = findReadLaterFocusTarget(sidebar, key)
    target?.focus()
    if (target === document.activeElement) readLaterFocusRef.current = undefined
  }, [modalOpen, phoneOracleOpen, readLaterReveal, selectedKey, settingsOpen, sidebarOpen, sidebarView, uiV2, v2Phone])

  function closeShellView() {
    setShellView(undefined)
    if (!desktopLayout) setSidebarOpen(true)
  }
  function leaveSettingsForRail(destination: 'sessions' | 'knowledge' | 'oracle') {
    setSettingsOpen(false)
    if (destination === 'sessions') {
      setSidebarView('sessions')
      requestSettingsSessionsFocus('.session-search input')
    } else if (destination === 'knowledge') {
      if (knowledgeMode === 'hidden') setKnowledgeMode(knowledgeOpenModeRef.current)
      requestSettingsExitFocus('#tab-knowledge')
    } else {
      setOracleFocusRequest((request) => request + 1)
      setOracleOpen(true)
    }
  }
  function drawerOwnsFocus(origin: Element | null): boolean {
    const drawer = sidebarRef.current
    // An open drawer can already have lost focus when one of its controls becomes disabled.
    return Boolean(drawer?.classList.contains('sidebar--open') &&
      (origin === document.body || drawer.contains(origin) || origin === sidebarScrimRef.current))
  }
  function dismissSidebar() {
    const origin = document.activeElement
    if (!desktopLayout) {
      if (sidebarView === 'knowledge' && knowledgeMode !== 'hidden' && drawerOwnsFocus(origin)) {
        knowledgeFocusRequest.current = { opening: true, origin }
      } else if (v2Phone && sidebarRef.current?.contains(origin)) {
        if (keyboardOpen) phoneSessionsFocusPending.current = true
        else phoneSessionsButtonRef.current?.focus({ preventScroll: true })
      }
    }
    setSidebarOpen(false)
  }
  function togglePhoneSessions(keyboard: boolean) {
    if (!phoneOracleOpen && sidebarOpen && sidebarView === 'sessions') {
      dismissSidebar()
      return
    }
    setOracleOpen(false)
    openSidebar('sessions')
    if (keyboard) window.requestAnimationFrame(() => {
      if (document.activeElement === phoneSessionsButtonRef.current && !sidebarRef.current?.inert) {
        sidebarRef.current?.querySelector<HTMLElement>('.session-list__heading h2')?.focus({ preventScroll: true })
      }
    })
  }
  function togglePhoneOracle(keyboard: boolean) {
    setSidebarOpen(false)
    toggleOracle()
    if (!oracleOpen && keyboard) {
      const opener = document.activeElement
      window.requestAnimationFrame(() => {
        if (document.activeElement === opener) {
          document.querySelector<HTMLButtonElement>('#oracle-panel button[aria-label="Close Oracle"]')?.focus({ preventScroll: true })
        }
      })
    }
  }
  function restoreSessionFocusFromOracle() {
    const drawer = sidebarRef.current
    if (v2Phone && drawer && !drawer.hasAttribute('inert')) {
      if (!drawer.contains(document.activeElement)) {
        const trigger = phoneSessionsButtonRef.current
        const destination = trigger?.getClientRects().length
          ? trigger
          : drawer.querySelector<HTMLElement>(sidebarView === 'knowledge'
              ? '.mobile-knowledge-heading button'
              : '.session-list__heading h2')
        destination?.focus({ preventScroll: true })
      }
      return true
    }
    return focusActiveSessionComposer()
  }
  function openShellSettings(opener: HTMLButtonElement) {
    if (!settingsOpen) settingsOpener.current = opener
    setSidebarOpen(false)
    setSettingsSection(undefined)
    setSettingsOpen(true)
  }
  function openManageComputers(opener: HTMLButtonElement) {
    if (!settingsOpen) {
      settingsOpener.current = opener.closest('.v2-sessions-actions')
        ?.querySelector<HTMLButtonElement>(':scope > button') ?? opener
    }
    setSettingsSection('settings-computers')
    setSettingsOpen(true)
  }
  function openShellFeature(id: string) {
    if (id === 'scheduler') setScheduleLink(undefined)
    setSidebarOpen(false)
    setShellView(id)
  }
  const shellNavigation = <ShellNavigation displayName={profile.displayName} layout={v2Phone ? 'v2-inline' : 'legacy'} onNewSession={openNewSession}
    oracleAvailable={oracleIndicator.available}
    unreadCount={notifications.unreadCount} offscreen={!desktopLayout && !sidebarOpen}
    onSettings={openShellSettings}
    onOpen={openShellFeature}
    onOracle={() => { setSidebarOpen(false); setOracleFocusRequest((request) => request + 1); setOracleOpen(true) }} />

  function computerAdded(computer: ComputerSummary) {
    forgottenComputers.current.delete(computer.id)
    liftUnpairedTombstones(computer.id)
    eventSequenceRef.current = nextSessionEventSequence()
    computerRecordSequenceRef.current.set(computer.id, eventSequenceRef.current)
    computersRef.current = upsertComputer(computersRef.current, computer)
    setComputers(computersRef.current)
  }

  // The pending settings actions retain the callbacks from submission.
  const pairingReplySequence = eventSequenceRef.current

  function reconcileUnseenPairingReply(computerId: string) {
    // The mutation succeeded, but its destination may already have retired
    // without this tab seeing it. Only a fresh roster can install it.
    void checkComputerConnections()
      .catch((error: unknown) => {
        if (isHubReadTimeout(error) || isHubReadUnavailable(error)) return checkComputerConnections()
        throw error
      })
      .then((roster) => {
        // The socket may have missed this pairing's existing sessions too.
        // Fetch them separately so failure cannot hide a confirmed pairing.
        if (roster.some(({ id }) => id === computerId)) return authoritativeRefreshRef.current()
      })
      .catch(() => undefined)
  }

  function applyComputerAddReply(computer: ComputerSummary) {
    if (isRetiredPairing(computer.id, computer.lifecycleGeneration)) return
    const current = computersRef.current.find(({ id }) => id === computer.id)
    if (!current) {
      reconcileUnseenPairingReply(computer.id)
      return
    }
    // Add can reuse an ID when this tab missed Remove. Replace only the
    // generation from submission, never a pairing already installed live.
    const submitted = computers.find(({ id }) => id === computer.id)
    if (!submitted?.lifecycleGeneration || current.lifecycleGeneration !== submitted.lifecycleGeneration ||
      unpairedSince(computer.id, pairingReplySequence) || !pairingChanged(computer)) return
    computerRemoved(computer.id)
    computerAdded(computer)
  }

  function applyComputerReconnectReply(computer: ComputerSummary) {
    const submitted = computers.find(({ id }) => id === computer.id)
    const current = computersRef.current.find(({ id }) => id === computer.id)
    // Reconnect is not permission to change the pairing. Keep a newer
    // computer record (even of the same generation) or its removal.
    if (!submitted || submitted !== current || submitted.lifecycleGeneration !== computer.lifecycleGeneration) return
    computerAdded(computer)
  }

  function applyComputerRemoveReply(computerId: string, generation?: string) {
    const current = computersRef.current.find(({ id }) => id === computerId)
    if (generation !== undefined) {
      rememberRetiredPairing(computerId, generation)
    } else {
      const submitted = computers.find(({ id }) => id === computerId)
      if (current === submitted && current) {
        computerRemoved(computerId)
        return
      }
    }
    if (!current) return
    if (generation === undefined || current.lifecycleGeneration !== generation) {
      // Older hubs can remove by ID alone. Reconcile from the roster rather
      // than applying their acknowledgment to a pairing we didn't submit.
      void checkComputerConnections().catch(() => undefined)
      return
    }
    computerRemoved(computerId)
  }

  function computerRemoved(computerId: string) {
    rememberRetiredPairing(computerId)
    eventSequenceRef.current = nextSessionEventSequence()
    computerEventSequenceRef.current.set(computerId, eventSequenceRef.current)
    computersRef.current = computersRef.current.filter((computer) => computer.id !== computerId)
    setComputers(computersRef.current)
    forgetComputerKnowledge(computerId)
    // The removal event may never arrive (socket down), so fence late responses
    // and drop browser-held state here exactly as a snapshot removal does.
    discardUnpairedComputers(new Set([computerId]))
  }

  function computerReplaced(previousComputerId: string, computer: ComputerSummary) {
    // Replace checks the displayed generation before submitting and keeps this
    // render's callback. Compare it with the live records, even before React
    // has rendered a pairing change received on the socket.
    const submitted = computers.find(({ id }) => id === previousComputerId)
    const previous = computersRef.current.find(({ id }) => id === previousComputerId)
    const destination = computersRef.current.find(({ id }) => id === computer.id)
    if (!computer.lifecycleGeneration) return
    const submittedGeneration = submitted?.lifecycleGeneration
    const sourceMatches = submittedGeneration !== undefined && previous?.lifecycleGeneration === submittedGeneration
    if (submittedGeneration !== undefined &&
      (previousComputerId !== computer.id || submittedGeneration !== computer.lifecycleGeneration)) {
      rememberRetiredPairing(previousComputerId, submittedGeneration)
    }
    // The reply proves that the original source generation retired even if
    // only the destination's event arrived. Leave a re-paired source alone.
    if (computer.id !== previousComputerId && sourceMatches) computerRemoved(previousComputerId)
    if (isRetiredPairing(computer.id, computer.lifecycleGeneration)) return
    if (!destination) {
      reconcileUnseenPairingReply(computer.id)
      return
    }
    if (destination.lifecycleGeneration === computer.lifecycleGeneration) return
    // Legacy Replace can reuse only the still-displayed source pairing.
    if (computer.id !== previousComputerId || !sourceMatches || unpairedSince(computer.id, pairingReplySequence)) return
    computerRemoved(previousComputerId)
    computerAdded(computer)
  }

  function isRetiredPairing(id: string, generation: string | undefined) {
    return generation !== undefined && retiredPairings.current.get(id)?.has(generation)
  }

  function rememberRetiredPairing(
    id: string,
    generation = computersRef.current.find((computer) => computer.id === id)?.lifecycleGeneration,
  ) {
    if (generation === undefined) return
    // A buffered removal is not the end of the fence. The hub can reuse the
    // ID after Remove/Add, but the retired generation never owns it again.
    const retired = retiredPairings.current.get(id) ?? new Set<string>()
    if (retired.has(generation)) return
    // The HTTP reply or roster can retire this pairing before its event.
    eventSocketPatchesRef.current?.forgetComputer(id, generation)
    retired.add(generation)
    retiredPairings.current.set(id, retired)
  }

  function pairingChanged(computer: ComputerSummary): boolean {
    const previous = computersRef.current.find(({ id }) => id === computer.id)
    return !computer.isLocal && previous?.lifecycleGeneration !== undefined && computer.lifecycleGeneration !== undefined &&
      previous.lifecycleGeneration !== computer.lifecycleGeneration
  }

  function recordingOrigin(key: string): Origin {
    return { target: key, generation: computersRef.current.find(({ id }) => key.startsWith(`${id}:`))?.lifecycleGeneration }
  }

  /** Not once the session's computer has another pairing than it had then, both being known. */
  function pairedAsRecorded({ target, generation }: Origin): boolean {
    const now = recordingOrigin(target).generation
    return generation === undefined || now === undefined || generation === now
  }

  /**
   * Browser-held state for a computer that is no longer paired: its sessions
   * go with it, so nothing held for them can ever be settled again. Left
   * behind, the text of a prompt that failed stayed in this browser's storage
   * for good, and side answers stayed on screen. Shared by the removal event
   * and a connection check that finds the computer unpaired.
   */
  function discardComputerLocalState(computerId: string) {
    const owned = (key: string) => key.startsWith(`${computerId}:`)
    void discardRecordings(owned).catch(() => undefined)
    for (const [id, entry] of sessionStartRequests.current) {
      if (entry.pairing.computerId === computerId) retireSessionCreation(id)
    }
    sessionCreationQueues.current.delete(computerId)
    updateHeldQueues((current) =>
      Object.keys(current).filter(owned).reduce((queues, key) => dropHeldQueue(queues, key), current))
    const delivery = heldDeliveryRef.current
    if (delivery?.message.pairing.computerId === computerId) {
      heldDeliveryRef.current = undefined
      submissionsInFlight.current.delete(delivery.key)
      submissionAnchors.current.delete(delivery.key)
    }
    for (const key of Object.keys(restoredDraftStamps.current)) {
      if (owned(key)) {
        forgetRestoredDraft(key)
        handledFailures.current.delete(key)
        unshownFailures.current.delete(key)
      }
    }
    for (const key of acceptedSubmissionTokens.current.keys()) {
      if (owned(key)) acceptedSubmissionTokens.current.delete(key)
    }
    for (const key of replacedInto.current.keys()) {
      if (owned(key)) replacedInto.current.delete(key)
    }
    for (const key of adoptedReplacements.current) {
      if (owned(key)) adoptedReplacements.current.delete(key)
    }
    setSideQuestions(withoutSideQuestions(owned))
    // Nothing on a computer that has gone is still on its way.
    for (const key of [...pendingReplacements.current]) {
      if (owned(key)) {
        pendingReplacements.current.delete(key)
        settleAttachmentTargetWaiters(key, undefined)
      }
    }
    for (const session of sessionsRef.current) {
      if (session.computerId === computerId) {
        submissionAnchors.current.delete(sessionKey(session))
        forgetAttachments(sessionKey(session))
      }
    }
    updateComposerDrafts(
      Object.keys(composerDraftsRef.current).filter(owned),
      (current) => Object.fromEntries(Object.entries(current).filter(([key]) => !owned(key))),
    )
  }

  /**
   * Sessions, task caches and browser-held state for computers a snapshot
   * found unpaired. Shared by every snapshot (connection check, reconnect,
   * startup), so whichever one wins still cleans up.
   */
  function tombstoneUnpairedSession(computerId: string, key: string) {
    if (removedSessions.current.has(key)) return
    removedSessions.current.add(key)
    const keys = unpairedTombstones.current.get(computerId) ?? new Set<string>()
    keys.add(key)
    unpairedTombstones.current.set(computerId, keys)
  }

  /** A deletion or close owns the tombstone from now on, so pairing again does not lift it. */
  function claimTombstone(key: string) {
    unpairedTombstones.current.get(key.slice(0, key.indexOf(':')))?.delete(key)
  }

  function liftUnpairedTombstones(computerId: string) {
    for (const key of unpairedTombstones.current.get(computerId) ?? []) removedSessions.current.delete(key)
    unpairedTombstones.current.delete(computerId)
  }

  function discardUnpairedComputers(forgotten: ReadonlySet<string>) {
    if (!forgotten.size) return
    // Only a newer computer event can keep a computer; a newer session event does not re-pair its owner.
    const keepSession = (session: ManagedSession) => !forgotten.has(session.computerId)
    const keepSessionKey = (key: string) => !forgotten.has(key.slice(0, key.indexOf(':')))
    // Fence older responses even if the same computer is paired again before they finish.
    const removedAtSequence = nextSessionEventSequence()
    eventSequenceRef.current = removedAtSequence
    for (const id of forgotten) computerEventSequenceRef.current.set(id, removedAtSequence)
    for (const id of forgotten) discardComputerLocalState(id)
    for (const session of sessionsRef.current) {
      if (!keepSession(session)) {
        const key = sessionKey(session)
        tombstoneUnpairedSession(session.computerId, key)
        sessionEventSequenceRef.current.set(key, removedAtSequence)
      }
    }
    for (const key of new Set([
      ...Object.keys(backgroundTaskSnapshotsRef.current),
      ...backgroundTaskRequestsRef.current.keys(),
    ])) {
      if (!keepSessionKey(key)) {
        backgroundTaskEventSequenceRef.current.set(key, removedAtSequence)
        const queuedRefreshes = queuedBackgroundTaskRefreshesRef.current
        if (backgroundTaskRequestsRef.current.has(key)) queuedRefreshes.set(key, queuedRefreshes.get(key) ?? false)
      }
    }
    sessionsRef.current = sessionsRef.current.filter(keepSession)
    setSessions((current) => current.filter(keepSession))
    if (selectedRef.current && !keepSession(selectedRef.current)) selectedRef.current = undefined
    const selectedKey = selectedKeyStateRef.current
    if (selectedKey && !keepSessionKey(selectedKey)) {
      // Same-ID replacement immediately lifts old tombstones. Do not leave
      // an old selection around for the new pairing's first detail refresh.
      const fallback = fallbackSessionKey(sessionsRef.current, closingSessionsRef.current)
      selectedKeyStateRef.current = fallback
      setSelectedKey((current) => current && !keepSessionKey(current) ? fallback : current)
    }
    const tasks = (current: Record<string, BackgroundTaskSnapshot>) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => keepSessionKey(key)))
    backgroundTaskSnapshotsRef.current = tasks(backgroundTaskSnapshotsRef.current)
    setBackgroundTaskSnapshots(tasks)
  }

  async function checkComputerConnections() {
    const generation = ++snapshotGeneration.current
    const startedAtSequence = eventSequenceRef.current
    const loaded = await listComputers()
    applyComputerSnapshot(loaded, startedAtSequence, generation)
    return computersRef.current
  }

  const headerSession = uiV2 ? selected ?? selectedStart : undefined
  const headerMode = executionModeName(headerSession?.executionMode)
  const headerIdentity = headerSession ? (
    <span className="conversation-header__identity">
      <span className="conversation-header__provider">
        {headerSession.provider === 'claude' ? 'Claude' : 'Copilot'}
        {headerMode ? <> <i aria-hidden="true">|</i> {headerMode}</> : null}
      </span>
      <span className="conversation-header__computer" title={headerSession.computerName}>
        on {headerSession.computerName}
      </span>
    </span>
  ) : null
  // Fork state of each listed computer's current pairing, by session key.
  const listedForkState = <T,>(entries: [string, T][]) => new Map(computers.flatMap((computer) => entries
    .filter(([key]) => key.startsWith(`${computer.id}:`) && key.endsWith(`\n${computer.lifecycleGeneration ?? ''}`))
    .map(([key, value]) => [key.slice(0, key.lastIndexOf('\n')), value] as const)))
  const listedForkingSessions = new Set(listedForkState([...forkingSessions].map((key) => [key, true])).keys())
  // A fork refused or left unclear, which the row says until its strip settles it.
  const listedForkProblems = listedForkState(Object.entries(forkOutcomes).filter(([, outcome]) => !outcome.child))
  const headerSessionArchived = selected?.archivedAt && selectedComputerOnline
  const selectedHeaderPresentation = headerSession && selected && !headerSessionArchived
    ? sessionPresentation(selected, selectedBackgroundTasks, selectedComputerOnline)
    : null
  const headerPresentation = headerSession ? (
    headerSessionArchived && selected
      ? { state: 'archived', label: 'Archived', description: retainedSessionNotice(selected) }
      : selectedHeaderPresentation ?? (selectedStart?.failure
        ? { state: 'error', label: 'Failed', description: undefined }
        : { state: 'running', label: 'Creating', description: undefined })
  ) : null
  const headerBadgeClass = headerPresentation ? `session-state session-state--${headerPresentation.state}` : ''
  const titleText = selected?.title || (selectedStart ? 'New session' : 'Agentic Remote')
  const headerTitle = (
    <strong>
      {selected ? (
        <span className="conversation-header__origin">
          <SessionOriginBadge compact provenance={selected.provenance} />
          <SessionOriginRunLink compactHeader={uiV2} provenance={selected.provenance} onOpenRun={(target) => {
            setScheduleLink(target); setShellView('scheduler')
          }} />
        </span>
      ) : null}
      {headerPresentation ? <span className="conversation-header__name">{titleText}</span> : titleText}
    </strong>
  )

  const sessionNavigation = (
    <>
        {v2Desktop ? (
          <DesktopRail
            brandIcon={brandIcon}
            knowledgeOpen={knowledgeMode !== 'hidden'}
            oracle={oracleIndicator}
            oracleOpen={oracleOpen}
            order={profile.railOrder}
            unreadCount={notifications.unreadCount}
            onKnowledge={() => settingsOpen ? leaveSettingsForRail('knowledge') : toggleKnowledgePanel()}
            onManageComputers={openManageComputers}
            onNewSession={() => { setSettingsOpen(false); openNewSession() }}
            onOpen={(id) => { setSettingsOpen(false); openShellFeature(id) }}
            onOracle={() => settingsOpen ? leaveSettingsForRail('oracle') : toggleOracle()}
            onRecentlyClosed={() => { setSettingsOpen(false); openRecentlyClosed() }}
            onSessions={showDesktopSessions}
            onSettings={openShellSettings}
          />
        ) : desktopRail && desktopLayout ? shellNavigation : null}
        <div className="mobile-knowledge-heading" hidden={sidebarView !== 'knowledge'}>
          <button
            aria-label="Back to sessions"
            className="icon-button"
            onClick={() => setSidebarView('sessions')}
            type="button"
          >
            <ChevronLeft aria-hidden="true" size={20} />
          </button>
          <div>
            <strong>Knowledge</strong>
            <small>{selected?.title || 'Knowledge library'}</small>
          </div>
          <button
            aria-label="New Knowledge folder"
            className="icon-button"
            onClick={() => beginRootCreation()}
            type="button"
          >
            <Plus aria-hidden="true" size={18} />
          </button>
          <button
            aria-label="Close files"
            className="icon-button"
            onClick={dismissSidebar}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <div className="brand">
          <img
            alt=""
            className="brand__mark"
            height={36}
            src={brandIcon}
            width={36}
          />
          <div>
            <strong>Agentic Remote</strong>
            <span>Agents &amp; knowledge, together</span>
          </div>
          <button
            aria-label="Close sessions"
            className="icon-button sidebar__close"
            onClick={dismissSidebar}
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar__body" inert={v2Desktop && settingsOpen}>
            <DndContext
              accessibility={sessionListAccessibility}
              collisionDetection={sessionListCollisions}
              onDragCancel={() => {
                sortableDragActiveRef.current = false
              }}
              onDragEnd={(event) => {
                sortableDragActiveRef.current = false
                handleDragEnd(event)
              }}
              onDragStart={({ active }) => {
                sortableDragActiveRef.current = true
                // Picked up again, the kept row stays mounted for the whole drag.
                setKeyboardMovedKey((key) => (key && `session:${key}` === String(active.id) ? key : undefined))
              }}
              sensors={sessionListSensors}
            >
              <SessionNavigation
                compactHeading={uiV2}
                onBackToWorkspace={v2Phone ? dismissSidebar : undefined}
                onManageComputers={v2Phone ? openManageComputers : undefined}
                onOpenScheduleRun={(target) => {
                  setScheduleLink(target); setSidebarOpen(false); setShellView('scheduler')
                }}
                backgroundTasks={backgroundTaskSnapshots}
                view={navigationView}
                query={sessionQuery}
                filter={sessionFilter}
                showHidden={showHiddenSessions}
                showHiddenSaving={savingHiddenVisibility}
                onQueryChange={(query) => {
                  setReadLaterReveal(undefined)
                  setSessionQuery(query)
                }}
                onFilterChange={(filter) => {
                  setReadLaterReveal(undefined)
                  setSessionFilter(filter)
                }}
                onShowHiddenChange={changeShowHiddenSessions}
                onRefresh={refreshAuthoritative}
                // The list follows the event socket too, also when it was already stale;
                // with a notice up, the read's own error, unless it repeats the notice.
                refreshMessage={freshnessMessage}
                refreshState={hubSocketLost && !signInExpired && refreshState !== 'refreshing' ? 'stale' : refreshState}
                signInExpired={signInExpired}
                loadingError={sessionLoadError}
                loadingErrorUnanswered={sessionLoadError !== undefined && isNoAnswerText(sessionLoadError)}
                onNewSession={openNewSession}
                loading={loading}
                pendingCreations={placedSessionCreations}
                onSelectPendingCreation={selectPendingCreation}
                onOpenSessionTasks={openTasksForSession}
                onCloseSession={requestSessionClose}
                onSelectSession={selectSession}
                selectedKey={selectedKey}
                sort={sessionSort}
                onSortChange={changeSessionSort}
                closingSessions={closingSessions}
                forkingSessions={listedForkingSessions}
                forkProblems={listedForkProblems}
                hiddenSessions={hiddenSessionKeys}
                hidingSessions={hidingSessions}
                onToggleSessionHidden={toggleSessionHidden}
                unreadSessions={listedUnreadKeys}
                markingUnreadSessions={markingUnreadKeys}
                onToggleSessionUnread={toggleSessionUnread}
                onForkSession={requestSessionFork}
                forkBlocked={sessionForkBlocked}
                recentlyClosedCount={recentlyClosed.sessions?.length}
                onOpenRecentlyClosed={openRecentlyClosed}
                categoryActions={categoryActions}
              />
            </DndContext>
        </div>
    </>
  )
  const knowledgeTree = knowledgeMode !== 'hidden' ? (
          <div className="sidebar-knowledge">
          <div className="sidebar-knowledge__heading">
            <BookOpen aria-hidden="true" size={14} />
            <strong>{v2Desktop ? 'Files' : 'Knowledge'}</strong>
            <span>Read-only</span>
            <button
              aria-label="Add a Knowledge folder"
              className="icon-button sidebar-knowledge__add"
              onClick={() => beginRootCreation()}
              type="button"
            >
              <Plus aria-hidden="true" size={16} />
            </button>
          </div>
          <nav aria-label="Knowledge" className="knowledge-tree" ref={knowledgeTreeRef}>
            <KnowledgeRootSelector
                  root={displayedKnowledgeRoot}
                  status={knowledgeRootStatus}
                  loading={sessionKnowledgeRoot.loading}
                  onChoose={openRootPicker}
                  emptyLabel={selected ? 'Choose a session root' : 'Choose a Knowledge folder'}
            />
            {activeRoot && !sessionRootSwitching && !sessionRootUnassigned && !sessionRootUnavailable ? (
              <>
                <div className="knowledge-toolbar">
                  <div
                    aria-label="Knowledge folder"
                    className="knowledge-crumbs"
                    role="group"
                  >
                    {knowledgeCrumbs(knowledgePath, activeRoot.name).map(
                      (crumb, index, all) => (
                        <span key={crumb.path}>
                          {index > 0 ? (
                            <span
                              aria-hidden="true"
                              className="knowledge-crumbs__sep"
                            >
                              /
                            </span>
                          ) : null}
                          <button
                            aria-current={
                              index === all.length - 1 ? 'true' : undefined
                            }
                            onClick={() =>
                              void openKnowledgeFolder(crumb.path)
                            }
                            type="button"
                          >
                            {crumb.name}
                          </button>
                        </span>
                      ),
                    )}
                  </div>
                  {canMoveSessionHere ? (
                    <button
                      aria-label="Move session to this folder"
                      className="icon-button"
                      disabled={movingSessionFolder || selectedMoveBusy}
                      onClick={() => void moveSessionToBrowsedFolder()}
                      title={
                        selectedMoveBusy
                          ? 'Wait for the current agent turn to finish'
                          : `Move this session to ${browsedFolderPath}`
                      }
                      type="button"
                    >
                      <FolderInput size={14} />
                    </button>
                  ) : null}
                  <button
                    aria-label="Refresh current folder"
                    className="icon-button"
                    disabled={knowledgeLoading || knowledgeFolders[knowledgePath]?.loading}
                    onClick={() => void refreshKnowledgeFolder()}
                    title="Refresh files in the current folder"
                    type="button"
                  >
                    <RefreshCw size={14} />
                  </button>
                  <button
                    aria-label="Collapse all folders"
                    className="icon-button"
                    disabled={expandedKnowledge.length === 0}
                    onClick={collapseKnowledgeTree}
                    type="button"
                  >
                    <ChevronsDownUp size={14} />
                  </button>
                </div>
                <div
                  className="knowledge-nodes"
                  onKeyDown={knowledgeTreeKeyDown}
                  role="tree"
                >
                  {knowledgeRows.map(
                    (row) =>
                      row.type === 'status' ? (
                        <div
                          className={`knowledge-node__status${
                            row.variant === 'error'
                              ? ' knowledge-node__status--error'
                              : ''
                          }`}
                          key={`${row.variant}:${row.path}`}
                          role={row.variant === 'error' ? 'alert' : 'status'}
                          style={
                            {
                              '--knowledge-depth': row.depth,
                            } as CSSProperties
                          }
                        >
                          <span>{row.variant === 'loading'
                            ? row.message || 'Loading...'
                            : row.variant === 'empty'
                              ? 'Empty folder'
                              : row.message && repeatsNotice(row.message)
                                ? "Couldn't load this folder."
                                : row.message}</span>
                          {row.variant === 'error' ? (
                            <button
                              aria-label={`Retry loading ${row.path === '.' ? 'root folder' : row.path}`}
                              disabled={knowledgeFolders[row.path]?.loading}
                              onClick={() => void refreshKnowledgeFolder(row.path)}
                              type="button"
                            >
                              Retry
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <button
                          aria-current={
                            knowledgeFile?.path === row.path
                              ? 'page'
                              : undefined
                          }
                          aria-expanded={
                            row.expandable ? row.expanded : undefined
                          }
                          aria-level={row.depth + 1}
                          className={`knowledge-node${
                            knowledgeFile?.path === row.path
                              ? ' knowledge-node--active'
                              : ''
                          }`}
                          data-knowledge-path={row.path}
                          key={row.path}
                          onClick={(event) =>
                            row.expandable
                              ? void toggleKnowledgeFolder(row.path)
                              : void openKnowledgeFile(row.path, undefined, false, undefined, event.detail === 0)
                          }
                          role="treeitem"
                          title={row.path}
                          style={
                            {
                              '--knowledge-depth': row.depth,
                            } as CSSProperties
                          }
                          type="button"
                        >
                          {row.expandable ? (
                            <ChevronRight
                              aria-hidden="true"
                              className={`knowledge-chevron${
                                row.expanded ? ' knowledge-chevron--open' : ''
                              }`}
                              size={13}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="knowledge-chevron knowledge-chevron--leaf"
                            />
                          )}
                          {row.entry.kind === 'directory' ? (
                            row.expanded ? (
                              <FolderOpen aria-hidden="true" size={16} />
                            ) : (
                              <Folder aria-hidden="true" size={16} />
                            )
                          ) : (
                            <WorkspaceFileIcon kind={row.entry.kind} />
                          )}
                          <span className="knowledge-node__name">
                            {row.entry.name}
                          </span>
                        </button>
                      ),
                  )}
                </div>
              </>
            ) : (
              <div className="knowledge-navigation-empty">
                <FolderOpen aria-hidden="true" size={24} />
                <strong>{sessionRootUnavailable ? 'This folder is unavailable' : 'A root for this session'}</strong>
                <p>{sessionRootUnavailable
                  ? 'The saved reference has not been replaced. Retry or choose another folder.'
                  : 'Use the session folder or link an existing Knowledge folder.'}</p>
                <button className="secondary-button" onClick={openRootPicker} type="button">Choose a folder</button>
              </div>
            )}
          </nav>
          </div>
  ) : null

  return (
    <SettingsPageNavigationContext.Provider value={uiV2 && settingsOpen}>
    <div
      className={`app-shell ${v2Desktop || (desktopRail && !v2Phone) ? 'app-shell--rail' : ''} ${
        keyboardOpen ? 'app-shell--keyboard-open' : ''
      } ${viewportFillsWindow ? 'app-shell--fills-window' : ''} ${
        viewportFillsScreen ? 'app-shell--fills-screen' : ''
      } ${
        bottomNotices ? 'app-shell--bottom-notices' : ''
      } ${
        !v2Desktop &&
        oracleOpen &&
        oracleIndicator.available &&
        effectiveOraclePlacement === 'docked'
          ? 'app-shell--oracle-docked'
          : ''
      }`}
      data-accent-theme={accentTheme}
      data-appearance={appearance}
      data-ui={uiV2 ? 'v2' : undefined}
      data-settings-page={uiV2 && settingsOpen ? '' : undefined}
      data-sidebar-view={sidebarView}
      data-sessions-collapsed={sessionsCollapsed || undefined}
      onCompositionStartCapture={(event) => { composingField.current = event.target }}
      onKeyDown={appKeyDown}
      onTouchCancel={() => {
        sidebarGestureRef.current = undefined
      }}
      onTouchEnd={sidebarTouchEnd}
      onTouchStart={sidebarTouchStart}
      style={
        {
          // Closed installed layouts use CSS geometry, not reported pixels.
          ...(viewportFillsWindow
            ? {}
            : {
                '--visual-viewport-height': `${viewportHeight}px`,
                '--visual-viewport-top': `${viewportOffsetTop}px`,
              }),
          ...(errorsAboveKeyboard ? { '--bottom-notices-reserve': `${KEYBOARD_ERROR_ROOM}px` } : {}),
          '--sidebar-width': `${sidebarWidth}px`,
          ...(v2Desktop ? { '--v2-rail-width': `${railWidth}px` } : {}),
          '--oracle-panel-width': `${oraclePanelWidth ?? 440}px`,
          ...(bottomNotices ? { '--bottom-notices-height': `${bottomNoticeHeight}px` } : {}),
        } as CSSProperties
      }
    >
      <div
        aria-label="Resize sidebar"
        aria-orientation="vertical"
        aria-valuemax={sidebarResizeLimit}
        aria-valuemin={SIDEBAR_WIDTH_MIN}
        aria-valuenow={sidebarWidth}
        className="sidebar-resizer"
        inert={v2Desktop && settingsOpen}
        data-resizing={resizingSidebar ? 'true' : 'false'}
        onDoubleClick={resetSidebarWidth}
        onKeyDown={sidebarResizeKeyDown}
        onLostPointerCapture={sidebarResizeEnd}
        onPointerDown={sidebarResizeStart}
        onPointerMove={sidebarResizeMove}
        onPointerUp={sidebarResizeEnd}
        role="separator"
        tabIndex={0}
      />
      <aside
        className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}
        id={v2Phone ? phoneSessionsId : undefined}
        inert={phoneOracleOpen || (v2Phone && !sidebarOpen)}
        ref={sidebarRef}
      >
        {sessionNavigation}
        {!v2Desktop && knowledgeTree}
        {knowledgeMode !== 'hidden' ? (
          <button
            className="mobile-knowledge-entry"
            onClick={() => openSidebar('knowledge')}
            type="button"
          >
            <BookOpen aria-hidden="true" size={17} />
            Knowledge files
            <ChevronRight aria-hidden="true" size={16} />
          </button>
        ) : null}
        <div className="sidebar-settings">
          {!desktopRail && !uiV2 && <button
            aria-label="App settings"
            className="sidebar-settings__button"
            onClick={(event) => openShellSettings(event.currentTarget)}
            title="App settings"
            type="button"
          >
            <Settings size={18} />
            <span>
              <strong>App settings</strong>
              <small>Notifications, updates, and display</small>
            </span>
          </button>}
          {/* Without the rail, feature views open from icons beside App settings. */}
          {v2Phone || (!desktopRail && !v2Desktop) ? shellNavigation : null}
          {/* On a phone the session list covers the conversation and its
              Oracle bubble, so Oracle is offered here too; CSS shows this
              copy only there. */}
          <OracleButton
            className="sidebar-settings__oracle"
            compact
            indicator={oracleIndicator}
            offscreen={!sidebarOpen}
            onToggle={toggleOracle}
            open={oracleOpen}
            shortcutLabel={shortcutKeys('toggleOracle')}
          />
          {!uiV2 && <button
            aria-label="Manage computers"
            className="icon-button manage-computers-button"
            onClick={(event) => openManageComputers(event.currentTarget)}
            type="button"
          >
            <MonitorCog aria-hidden="true" size={18} />
          </button>}
        </div>
        {desktopRail && !desktopLayout && !v2Phone ? shellNavigation : null}
      </aside>

      {/* Outside the sidebar, which a phone hides while its drawer shows
          Knowledge, so a change from the session's actions is still said. */}
      <div aria-live="polite" className="visually-hidden session-category-announcement" role="status">
        {categoryAnnouncement}
      </div>
      <div aria-live="polite" className="visually-hidden fork-announcement" role="status">
        {forkAnnouncement}
      </div>
      {/* Mounted before the open session's line comes, and outside the strip
          the keyboard hides, so a new line is said at once. */}
      <div aria-live="polite" className="visually-hidden session-line-announcement" role="status">
        {sessionLineSentence}
      </div>

      {sidebarOpen ? (
        <button
          aria-hidden={v2Phone || undefined}
          aria-label="Close sessions"
          className="sidebar-scrim"
          onClick={dismissSidebar}
          ref={sidebarScrimRef}
          tabIndex={v2Phone ? -1 : undefined}
          type="button"
        />
      ) : null}


      {v2Phone ? (
        <PhoneNavBar
          needsCount={navigationView.counts.attention}
          oracle={oracleIndicator}
          oracleOpen={oracleOpen}
          sessionsOpen={!phoneOracleOpen && sidebarOpen && sidebarView === 'sessions'}
          sessionsButtonRef={phoneSessionsButtonRef}
          onNewSession={openNewSession}
          onOracle={(keyboard) => {
            if (!settingsOpen) return togglePhoneOracle(keyboard)
            setSettingsOpen(false)
            setSidebarOpen(false)
            setOracleOpen(true)
            if (keyboard) requestSettingsExitFocus('#oracle-panel button[aria-label="Close Oracle"]')
          }}
          onSessions={(keyboard) => {
            if (!settingsOpen) return togglePhoneSessions(keyboard)
            setSettingsOpen(false)
            setOracleOpen(false)
            openSidebar('sessions')
            requestSettingsSessionsFocus(keyboard ? '.session-list__heading h2' : undefined)
          }}
          onSettings={openShellSettings}
        />
      ) : null}

      <ReaderWorkspace inert={workspaceCovered}
        mode={workspaceMode} sidePanel={v2Desktop}>
      <main className="conversation" hidden={workspaceMode === 'expanded'}>
        <header className="conversation-header">
          <button
            aria-label="Open sessions"
            className="icon-button mobile-menu"
            onClick={() => openSidebar('sessions')}
            ref={openSessionsButtonRef}
            type="button"
          >
            <Menu size={21} />
          </button>
          <div className="conversation-header__title">
            {headerPresentation ? (
              <div className="conversation-header__title-line">
                {headerTitle}
                <span className="conversation-header__state">
                  {selectedHeaderPresentation ? <SessionState presentation={selectedHeaderPresentation} /> : (
                    <span className={headerBadgeClass} title={headerPresentation.description}>
                      <span aria-hidden="true" className="status-dot" />
                      {headerPresentation.label}
                    </span>
                  )}
                </span>
              </div>
            ) : headerTitle}
            {selected ? (
              <span className="conversation-header__meta">
                {/* The description shrinks; the folder does not. On a phone
                    the icons leave little room, and letting this prefix take
                    what it likes clipped the folder away entirely -- which is
                    the only way into the workspace by touch. */}
                {headerIdentity ?? <span className="conversation-header__describes">
                  {`${providerName(selected.provider)}${
                    executionModeName(selected.executionMode)
                      ? ` · ${executionModeName(selected.executionMode)}`
                      : ''
                  } · ${selected.computerName} · `}
                </span>}
                {/* The folder the session is in is also the way into it, so it
                    does not need a button of its own in the header. */}
                <button
                  aria-label="Browse current session folder"
                  className="conversation-header__cwd"
                  onClick={() => {
                    setWorkspaceInitialPath(undefined)
                    setWorkspaceInitialKind(undefined)
                    setWorkspaceOpen(true)
                  }}
                  title={`Browse ${selected.cwd}`}
                  type="button"
                >
                  {shortPath(selected.cwd)}
                </button>
              </span>
            ) : selectedStart ? (
              <span className="conversation-header__meta">
                {headerIdentity ?? <span className="conversation-header__describes">
                  {`${providerName(selectedStart.provider)}${
                    executionModeName(selectedStart.executionMode)
                      ? ` · ${executionModeName(selectedStart.executionMode)}`
                      : ''
                  } · ${selectedStart.computerName} · `}
                </span>}
                {/* Its folder opens once it is a session. */}
                <span className="conversation-header__cwd conversation-header__cwd--pending">
                  {shortPath(selectedStart.cwd)}
                </span>
              </span>
            ) : (
              <span>Ready when you are</span>
            )}
            {headerPresentation ? (
              <span aria-hidden="true" className="conversation-header__state-space">
                <span className={headerBadgeClass} data-label={headerPresentation.label}>
                  <span className="status-dot" />
                </span>
              </span>
            ) : null}
          </div>
          {v2Desktop ? !activeTab && (
            <button aria-label="Show side panel" aria-controls="side-panel" className="icon-button knowledge-toggle"
              onClick={showSidePanel} ref={panelTrigger} title="Show side panel" type="button">
              <PanelRightOpen aria-hidden="true" size={18} />
            </button>
          ) : <button
            aria-label="Session knowledge"
            aria-pressed={knowledgeMode !== 'hidden'}
            className={`icon-button knowledge-toggle ${
              knowledgeMode !== 'hidden' ? 'icon-button--active' : ''
            }`}
            onClick={(event) => toggleKnowledgePanel(event.detail === 0, event.currentTarget)}
            ref={knowledgeTriggerRef}
            title={
              selected
                ? `Knowledge for this session (${shortcutKeys('toggleKnowledge')})`
                : `Knowledge (${shortcutKeys('toggleKnowledge')})`
            }
            type="button"
          >
            <BookOpen size={18} />
            <span className="header-action-label">Knowledge</span>
          </button>}
          {selected && selectedSupportsSideQuestions ? (
            <button
              aria-label="Ask a side question"
              aria-pressed={askingAside}
              className={`icon-button side-question-toggle ${
                askingAside ? 'icon-button--active' : ''
              }`}
              disabled={!askingAside && (Boolean(editingQueuedPromptId) || recording || dictationHere)}
              onClick={() => askingAside ? closeSideQuestion() : openSideQuestion()}
              title={askingAside
                ? 'Back to your message (Esc)'
                : 'Ask about this session without sending it a prompt (/ask)'}
              type="button"
            >
              <MessageCircleQuestion size={18} />
              <span className="header-action-label">Ask</span>
            </button>
          ) : null}
          {uiV2 && canReadLater(selected) ? (
            <div className="conversation-header__session-entry">
              <button
                aria-busy={unreadSaves.has(sessionKey(selected)) || undefined}
                aria-disabled={unreadSaves.has(sessionKey(selected)) || undefined}
                aria-label={`Read later: mark ${selected.title} unread and go back to sessions`}
                className="icon-button read-later"
                onClick={() => readSessionLater(selected)}
                title="Read later"
                type="button"
              >
                <Bookmark aria-hidden="true" size={18} />
                <span className="header-action-label">Read later</span>
              </button>
              {v2Phone ? null : (
                <button aria-label="New session" className="icon-button" onClick={openNewSession} type="button">
                  <Plus size={21} />
                </button>
              )}
            </div>
          ) : (
            <button aria-label="New session" className="icon-button" onClick={openNewSession} type="button">
              <Plus size={21} />
            </button>
          )}
          {selected ? (
            <SessionActions key={selectedKey}>
              {selectedForkBlocked !== forkUnsupported ? (
                <button className="session-action"
                  aria-describedby={selectedForkBlocked ? 'fork-session-blocked' : undefined}
                  disabled={Boolean(selectedForkBlocked)}
                  onClick={() => requestSessionFork(selected)}
                  type="button">
                  <GitFork aria-hidden="true" size={17} />
                  <span>
                    Fork session…
                    {selectedForkBlocked ? <small id="fork-session-blocked">{selectedForkBlocked}</small> : null}
                  </span>
                </button>
              ) : null}
              {/* The status line's task count opens them; while it's hidden, this does. In v2 always:
                  a short screen gives the status row to whatever line has something to answer. */}
              {selectedSupportsBackgroundTasks && (uiV2 || !(statusline.enabled && statusline.backgroundTasks)) ? (
                <button className="session-action" onClick={openBackgroundTasks} type="button">
                  <ListTodo aria-hidden="true" size={17} />
                  <span>Background tasks</span>
                </button>
              ) : null}
              <button
                aria-label="View session skills"
                className="session-action"
                onClick={() => openSessionResources('skills')}
                type="button"
              >
                <Command aria-hidden="true" size={17} />
                <span>Skills</span>
              </button>
              <button
                aria-label="View session MCP servers"
                className="session-action"
                onClick={() => openSessionResources('mcp')}
                type="button"
              >
                <Plug aria-hidden="true" size={17} />
                <span>MCP servers</span>
              </button>
              <hr className="session-actions__separator" />
              <button
                aria-label="Rename session"
                className="session-action"
                disabled={!selectedComputerOnline}
                onClick={() => setRenameOpen(true)}
                type="button"
              >
                <Pencil size={17} />
                <span>Rename session</span>
              </button>
              <button
                aria-label={
                  selectedNotificationsMuted
                    ? 'Unmute session notifications'
                    : 'Mute session notifications'
                }
                aria-pressed={selectedNotificationsMuted}
                className={`session-action ${
                  selectedNotificationsMuted ? 'session-action--active' : ''
                }`}
                disabled={mutingSession}
                onClick={() => void toggleSelectedSessionMute()}
                type="button"
              >
                {selectedNotificationsMuted ? (
                  <BellOff size={18} />
                ) : (
                  <Bell size={18} />
                )}
                <span>
                  {selectedNotificationsMuted
                    ? 'Unmute notifications'
                    : 'Mute notifications'}
                </span>
              </button>
              {selected.provider !== 'claude' &&
              selected.executionMode === 'sdk' &&
              selectedProviderCapability?.supportsTmuxMigration === true ? (
                <button
                  aria-label="Move session to tmux"
                  className="session-action"
                  disabled={movingToTmux || selectedLifecycleBlocked}
                  onClick={() => void moveSelectedSessionToTmux()}
                  title="Move this Copilot session to tmux"
                  type="button"
                >
                  <SquareTerminal size={18} />
                  <span>Move session to tmux</span>
                </button>
              ) : null}
              <button
                aria-label="Restart session"
                className="session-action"
                disabled={
                  restarting || selectedRestartBlocked
                }
                onClick={() => void restartSelectedSession()}
                type="button"
              >
                <RefreshCw size={17} />
                <span>Restart session</span>
              </button>
              {selectedShowsRecovery ? (
                <button
                  aria-label="Recover conversation"
                  className="session-action"
                  disabled={!selectedCanRecover || recovering}
                  onClick={() => void recoverSelectedConversation()}
                  type="button"
                >
                  <RefreshCw size={17} />
                  <span>Recover conversation</span>
                </button>
              ) : null}
              <hr className="session-actions__separator" />
              <button
                aria-label="Clear conversation"
                className="session-action session-action--danger"
                disabled={
                  clearing || selectedLifecycleBlocked
                }
                onClick={() => void clearSelectedConversation()}
                type="button"
              >
                <Eraser size={17} />
                <span>Clear conversation</span>
              </button>
              <button
                aria-describedby="close-session-description"
                aria-label="Close session"
                className="session-action session-action--danger"
                disabled={selectedClosing || !selectedComputerOnline}
                onClick={() => requestSessionClose()}
                type="button"
              >
                <Trash2 size={18} />
                <span>
                  Close session
                  <small id="close-session-description">
                    {selected && keepsClosedSessions(selected)
                      ? `Stops it; reopen it from Recently closed for ${CLOSED_SESSION_RETENTION_DAYS} days`
                      : 'Permanently deletes this session and history'}
                  </small>
                </span>
              </button>
            </SessionActions>
          ) : null}
        </header>
        {forkedFrom ? <ForkOrigin origin={forkedFrom} parent={forkParent} onOpen={selectSession} /> : null}

        <div className="timeline" onScroll={timelineScrolled} ref={attachTimeline}>
          {!selected && selectedStart ? (
            <SessionStart
              announceFailure={!newSessionOpen && creationRowStartId !== selectedStart.id}
              drafted={Boolean(composerDrafts[selectedStart.id]?.text.trim())}
              held={heldQueues[selectedStart.id]?.messages.length ?? 0}
              onDiscard={() => discardSessionCreation(selectedStart.id)}
              onRetry={() => retrySessionCreation(selectedStart.id)}
              start={selectedStart}
            />
          ) : !selected ? (
            <EmptyConversation
              onCreate={openNewSession}
              onKnowledge={(event) => openKnowledgePanel('docked', event.detail === 0, event.currentTarget)}
            />
          ) : loadingTranscript &&
          // An empty window is an answer: a session read ahead, or opened
          // before, as empty is drawn as empty while it is read again.
          !holdsTranscript(selected) &&
          selectedPendingEchoes.length === 0 ? (
            <div className="empty-chat">
              <span className="typing-indicator" aria-label="Loading conversation">
                <i />
                <i />
                <i />
              </span>
            </div>
          ) : selected.messages.length === 0 && selectedPendingEchoes.length === 0 ? (
            <div className="empty-chat">
              <span className="empty-chat__icon">
                <Bot size={24} />
              </span>
              <h2>What should we work on?</h2>
              <p>
                <strong>{providerName(selected.provider)}</strong> runs on{' '}
                <strong>{selected.computerName}</strong> in{' '}
                <code>{shortPath(selected.cwd)}</code>.
              </p>
            </div>
          ) : (
            <PauseFollowingContext.Provider value={pauseFollowing}><SessionReferencesContext value={sessionReferences}>
              <ConversationMessages
                activityFolds={activityFolds[sessionKey(selected)]}
                activityRows={activityRows[sessionKey(selected)]}
                carriedMessages={selected.carriedMessages}
                computerId={selected.computerId}
                currentToolId={currentTool?.id}
                earlierFailed={earlierLoads[sessionKey(selected)] === 'failed'}
                loadingEarlier={earlierLoads[sessionKey(selected)] === 'loading'}
                messagesStart={selected.messagesStart}
                onLoadEarlier={loadEarlierMessages}
                onShowAll={expandSelectedTranscript}
                onToggleActivity={toggleSelectedActivity}
                onToggleActivityFold={toggleSelectedActivityFold}
                sessionId={selected.id}
                showAll={expandedTranscripts[sessionKey(selected)] === true}
                // Identity is the computer and the session together: two
                // computers can hand out the same provider session id, and
                // keying on the id alone reuses this component between them,
                // carrying an expanded transcript across.
                key={sessionKey(selected)}
                messages={selected.messages}
                pendingEchoes={selectedPendingEchoes}
                provider={uiV2 ? selected.provider : undefined}
                uiV2={uiV2}
              />
            </SessionReferencesContext></PauseFollowingContext.Provider>
          )}
          {/* A stopped session's line names the request; the card comes with Reopen, when its button works. */}
          {selectedHasStaleInteraction && selectedShowsRecovery && sessionLine !== 'stopped' ? (
            <StaleInteractionRecoveryCard
              disabled={!selectedCanRecover || recovering}
              onRecover={() => void recoverSelectedConversation()}
              title={
                selected?.pendingPermission?.title ||
                selected?.pendingUserInput?.question ||
                'The provider is waiting on an expired request'
              }
            />
          ) : null}
          {uiV2 && selected ? (
            <ConversationPermission
              disabled={permissionBusy || selectedRetained}
              key={sessionKey(selected)}
              onReceiptVisible={pinTimelineIfFollowing}
              onReply={replyToPermission}
              permission={selected.pendingPermission}
              lastUserPosition={lastUserIndex < 0 ? undefined : (selected.messagesStart ?? 0) + lastUserIndex}
              transcriptEnd={holdsTranscript(selected) ? (selected.messagesStart ?? 0) + selected.messages.length : undefined}
            />
          ) : selected?.pendingPermission && !selected.pendingPermission.stale ? (
            <PermissionCard
              disabled={permissionBusy || selectedRetained}
              onReply={(optionId) => void replyToPermission(optionId)}
              permission={selected.pendingPermission}
            />
          ) : null}
          {selected?.pendingUserInput && !selected.pendingUserInput.stale ? (
            // Both the field draft and plan feedback belong to one request on
            // one computer, even if a different owner reports the same ID.
            selected.pendingUserInput.planApproval ? (
              <PlanApprovalCard
                disabled={userInputBusy || selectedRetained}
                key={`${selected.computerId}:${selected.id}:${selected.pendingUserInput.requestId}`}
                onReply={(input) => void answerUserInput(input)}
                plan={selected.pendingUserInput.planApproval}
              />
            ) : (
              <UserInputCard
                disabled={userInputBusy || selectedRetained}
                key={`${selected.computerId}:${selected.id}:${selected.pendingUserInput.requestId}`}
                onReply={(input) => void answerUserInput(input)}
                request={selected.pendingUserInput}
              />
            )
          ) : null}
          {selected?.activity &&
          // Nothing runs while the line says recovering or stopped, so the
          // activity is that state again; only a recovery brief's own words differ.
          !((sessionLine === 'recovering' || sessionLine === 'stopped') && !selected.recoverySeedState) &&
          !selected.pendingPermission &&
          !selected.pendingUserInput &&
          !hasRunningTool ? (
            <div className="activity-line">
              <span className="activity-pulse" />
              {selected.activity}
            </div>
          ) : null}
          <div aria-hidden="true" className="timeline-bottom" ref={bottomRef} />
        </div>
        {/* Over the timeline's bottom right, outside its scroll, so Oracle's
            bubble stays in the corner however short the conversation, and
            Scroll to latest stacks above it instead of underneath. While
            Oracle's panel covers that corner, the dock sits just left of it. */}
        <div
          className="timeline-dock"
          data-oracle-open={
            oraclePanelWidth === undefined ||
            effectiveOraclePlacement === 'docked'
              ? undefined
              : ''
          }
          style={oraclePanelWidth === undefined
            ? undefined
            : { '--oracle-panel-width': `${oraclePanelWidth}px` } as CSSProperties}
        >
          {selected && !followingLatest ? (
            <button
              aria-label="Scroll to latest"
              className="timeline-follow__button"
              onClick={followLatest}
              title="Scroll to latest"
              type="button"
            >
              <ChevronDown size={18} />
            </button>
          ) : null}
          {uiV2 ? null : <OracleButton
            floating
            indicator={oracleIndicator}
            onToggle={toggleOracle}
            open={oracleOpen}
            shortcutLabel={shortcutKeys('toggleOracle')}
          />}
        </div>

        {selected && statusline.enabled ? (
          <SessionStatusline
            session={selected}
            settings={statusline}
            phone={v2Phone}
            tasks={statusline.backgroundTasks && selectedSupportsBackgroundTasks ? { snapshot: selectedBackgroundTasks } : undefined}
            onOpenTasks={openBackgroundTasks}
          />
        ) : null}

        {selected || startingComposerSession ? (
          <Composer
            selected={selected ?? startingComposerSession!}
            // The open session's line sits just above the message box, so the
            // transcript gives up its bottom edge and nothing being read moves.
            notice={!selected ? null : sessionLine === 'recovering' ? (
              <div className="error-banner error-banner--recovery session-line" key={sessionLine} ref={fillStatusRow}>
                <span className="session-line__text">{sessionLineSentence}</span>
              </div>
            ) : sessionLine === 'stopped' ? (
              <div className="error-banner session-line session-line--stopped" key={sessionLine} ref={fillStatusRow}>
                <span className="session-line__text">{sessionLineSentence}</span>
                <span className="session-line__actions">
                  <button className="error-banner__retry" disabled={!selectedComputerOnline || reopening}
                    onClick={() => void reopenInterruptedSession()} type="button">
                    {reopening ? 'Reopening...' : 'Reopen session'}
                  </button>
                </span>
              </div>
            ) : sessionLine === 'expired' ? (
              <div className="error-banner session-line" key={sessionLine} ref={fillStatusRow}>
                <span className="session-line__text">{sessionLineSentence}</span>
              </div>
            ) : sessionLine === 'forking' ? (
              <div className="error-banner error-banner--recovery session-line" key={sessionLine} ref={fillStatusRow}>
                <span className="session-line__text">Forking this session…</span>
              </div>
            ) : sessionLine === 'fork-outcome' && selectedForkOutcome ? (
              <div className={`error-banner session-line${selectedForkOutcome.child ? ' error-banner--recovery' : ''}`}
                key={sessionLine} ref={fillStatusRow}>
                <span className="session-line__text">
                  {selectedForkOutcome.message}
                  {selectedForkOutcome.retry && selectedForkBlocked
                    ? <span id="fork-retry-blocked"> {selectedForkBlocked}</span> : null}
                </span>
                <span className="session-line__actions">
                  {selectedForkOutcome.child ? (
                    <button className="error-banner__retry"
                      onClick={() => openForkedSession(selected, selectedForkOutcome.child!)} type="button">Open</button>
                  ) : null}
                  {selectedForkOutcome.retry ? (
                    // Held rather than disabled, so focus stays on it while the reason shows.
                    <button aria-describedby={selectedForkBlocked ? 'fork-retry-blocked' : undefined}
                      aria-disabled={Boolean(selectedForkBlocked) || undefined} className="error-banner__retry"
                      onClick={() => { if (!selectedForkBlocked) requestSessionFork(selected) }} type="button">Try again</button>
                  ) : null}
                  <button aria-label="Dismiss fork status" onClick={() => dismissForkOutcome(selected)} type="button">
                    <X size={16} />
                  </button>
                </span>
              </div>
            ) : null}
            startingSession={!selected}
            heldQueue={selectedKey ? heldQueues[selectedKey] : undefined}
            onEditHeldMessage={(id) =>
              selectedKey && editHeldMessage(followReplacementsRef.current(selectedKey), id)}
            onRemoveHeldMessage={(id) => selectedKey && updateHeldQueues((current) =>
              removeHeldMessage(current, followReplacementsRef.current(selectedKey), id))}
            onRetryHeldMessages={() => selectedKey && updateHeldQueues((current) =>
              resumeHeldDelivery(current, followReplacementsRef.current(selectedKey)))}
            selectedRetained={selectedRetained}
            selectedQueueHeadIsSteering={selectedQueueHeadIsSteering}
            // A message for a session that is starting can be queued behind the turn it starts.
            selectedQueueAvailable={selected ? selectedQueueAvailable : true}
            foregroundTurnActive={selectedForegroundTurnActive}
            selectedComputerOnline={selectedComputerOnline}
            supportsQueuedPromptDispatch={selectedProviderCapability?.supportsQueuedPromptDispatch === true}
            providerCapability={selectedProviderCapability}
            queueActionId={queueActionId}
            queuedDispatching={Boolean(queueActionId && selectedKey &&
              queuedDispatchInFlight.current.get(selectedKey) === queueActionId)}
            // Holding a message for a session that is starting waits for nothing.
            sending={selected ? sending : false}
            editingQueuedPromptId={editingQueuedPromptId}
            queuedEditUnconfirmed={queuedEditUnconfirmed}
            composer={composerShown}
            expandedComposer={terminalDraftExpandedContent}
            uploadingFile={uploadingFile || selectedAttachments.some(({ status }) => status === 'uploading')}
            onlyReferencePending={!uploadingFile}
            transcribing={transcribing}
            // A held queue's line says its copy in the box may not have
            // arrived; while the keyboard hides the line, this note does, for
            // a restored copy of an uncertain failure too (#1052).
            deliveryUncertain={selected && queueHold(selected) && boxHoldsFailure(selected)
              ? holdLineHidden && Boolean(selected.failedPrompt?.uncertain ||
                composerDrafts[sessionKey(selected)]?.deliveryUncertain)
              : Boolean(selectedKey && composerDrafts[selectedKey]?.deliveryUncertain)}
            holdLineHidden={holdLineHidden}
            unfinishedRecording={selectedKey && (
              <UnfinishedRecording
                belongs={(origin) => followReplacementsRef.current(origin.target) === selectedKey && pairedAsRecorded(origin)}
                behind={Boolean(selected && (queueHold(selected) || deliveryWait(selected) || stoppedQueue(selected)))}
                hidden={holdLineHidden}
                onFocusLost={refocusLostQueueHold}
                place={(text, origin) => pairedAsRecorded(origin) && appendComposerForKey(selectedKey, text, true, true)}
              />
            )}
            composerStorageError={composerStorageError}
            acceptanceReceiptMissing={acceptanceReceiptMissing}
            missingAcceptanceOwners={missingAcceptanceOwners}
            askingAside={askingAside}
            sideQuestionDraft={sideQuestionDraft}
            sideQuestionPending={sideQuestionPending}
            sideQuestionHasEntries={Boolean(selectedSideThread?.entries.length)}
            sideQuestionPanel={askingAside && selectedSideThread && selected ? (
              <SideQuestionPanel
                entries={selectedSideThread.entries}
                markdownComponents={mermaidComponents}
                onClear={() => {
                  updateSideThread(sessionKey(selected), (thread) => ({
                    ...thread,
                    entries: [],
                  }))
                  // Clear goes away with the thread, so focus would fall to the page.
                  window.requestAnimationFrame(() => composerRef.current?.focus({ preventScroll: true }))
                }}
                onClose={closeSideQuestion}
                onRetry={(entry) => {
                  updateSideThread(sessionKey(selected), (thread) => ({
                    ...thread,
                    entries: thread.entries.filter((candidate) => candidate.id !== entry.id),
                  }))
                  void askSideQuestion(selected, entry.question)
                }}
                unavailableReason={selectedComputerOnline
                  ? undefined
                  : `Reconnect ${selected.computerName} to ask about this session.`}
              />
            ) : null}
            mentions={{ ...mentions, stateLabel: (session) => {
              const presentation = sessionPresentation(
                session, taskSnapshot(backgroundTaskSnapshots, session),
                computers.some((computer) => computer.id === session.computerId && computer.online),
              )
              return listedSessionPresentation(presentation, {
                uiV2,
                forking: listedForkingSessions.has(sessionKey(session)),
                forkProblem: listedForkProblems.get(sessionKey(session)),
              }).label
            } }}
            showCommandMenu={showCommandMenu}
            commandSuggestions={commandSuggestions}
            selectedCommandIndex={selectedCommandIndex}
            selectedAttachments={selectedAttachments}
            recording={recording}
            recordingSeconds={recordingSeconds}
            dictation={dictationHere && liveDictation.status !== 'idle'
              ? { status: liveDictation.status, seconds: liveDictation.seconds,
                listeningLevel: uiV2 ? liveDictation.listeningLevel : undefined }
              : undefined}
            cancelling={cancelling}
            readonlyResourceCommand={selected ? readonlyResourceCommand : undefined}
            composerDraftRecovered={composerDraftRecovered}
            phoneEnterCreatesNewline={phoneEnterCreatesNewline()}
            composerRef={composerRef}
            audioInputRef={audioInputRef}
            sensors={sensors}
            attachmentSize={attachmentSize}
            recordingDuration={recordingDuration}
            compactTokens={compactTokens}
            onQueueDragEnd={(event) => void queueDragEnded(event)}
            onEditQueuedPrompt={editQueuedPrompt}
            onRemoveQueuedPrompt={(promptId) => void manageQueuedPrompt(promptId, false)}
            onDiscardUnconfirmed={() => {
              if (selected?.queuedDispatch) void manageQueuedPrompt(selected.queuedDispatch.promptId, false)
            }}
            onResolveQueueHold={(action, failedAt) => void answerQueueHold(action, failedAt)}
            onQueueHoldFocusLost={refocusLostQueueHold}
            onReleaseQueueStop={(stoppedAt) => void releaseStoppedQueue(stoppedAt)}
            queueHoldSkip={selectedProviderCapability?.supportsSkipFailedPrompt === true}
            queueHoldInBox={boxHoldsFailure(selected)}
            onSaveQueuedPromptEdit={() => void saveQueuedPromptEdit()}
            onCancelQueuedPromptEdit={cancelQueuedPromptEdit}
            // A file is for the session; while the bar asks aside it would
            // land in the draft it is keeping out of sight. The drop is
            // still taken here, so the browser does not open the file.
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes('Files')) {
                event.preventDefault()
                if (askingAside || !selected) event.dataTransfer.dropEffect = 'none'
              }
            }}
            onDrop={askingAside
              ? (event) => event.preventDefault()
              : selected ? audioDropped : (event) => {
                if (event.dataTransfer.files.length === 0) return
                event.preventDefault()
                setError(`${startingAttachmentReason}.`)
              }}
            onSelectCommand={selectCommand}
            onRetryAttachment={(attachment) => {
              void retryAttachment(attachment)
              // A reference's file takes no focus when it arrives, and Retry goes away with it.
              if (attachment.reference) focusComposer(attachment.ownerKey)
            }}
            onRemoveAttachment={removeAttachment}
            onBeforeInput={composerBeforeInput}
            onCut={composerCut}
            onChange={(event) => {
              if (askingAside && selected) {
                const draft = event.target.value
                updateSideThread(sessionKey(selected), (thread) => ({ ...thread, draft }))
                return
              }
              if (dictationHere && liveDictation.draft !== undefined) {
                liveDictation.onUserEdit(liveDictation.draft, event.target.value)
                return
              }
              const { inputType } = event.nativeEvent as InputEvent
              // Only typing opens the menu; without an input type, the paste event said what this is.
              const inserted = /^insertFrom(?:Paste|Drop|Yank)/.test(inputType || composerEditRef.current?.inputType || '')
              composerChanged(event.target.value, inputType)
              if (inserted) mentions.moved(event.target)
              else mentions.typed(event.target, inputType)
            }}
            onKeyDown={askingAside ? sideQuestionKeyDown : composerKeyDown}
            onPaste={composerPasted}
            onFileChange={audioFileChanged}
            onStopRecording={stopRecording}
            onStopDictation={liveDictation.stop}
            onCancelDictation={liveDictation.cancel}
            onSubmitSideQuestion={submitSideQuestion}
            onStopSession={() => void stopSelectedSession()}
            onOpenAttachmentInput={() => audioInputRef.current?.click()}
            onStartRecording={startDictation}
            onSubmitMessage={(enqueue) => void submitMessage(enqueue)}
            onOpenRuntime={() => setRuntimeOpen(true)}
            loadingEarlierMessages={selected ? earlierLoads[sessionKey(selected)] === 'loading' : false}
            onLoadEarlierMessages={loadEarlierMessages}
            onRecallSentMessage={(id) => { navigateMessageHistory(-1, true, id) }}
            onUseSentMessage={() => {
              if (!selectedKey || !composerDraftsRef.current[selectedKey]) return false
              const history = composerHistoryRef.current[selectedKey]
              if (!history || history.index >= history.messages.length) return false
              // Invalidate the parked preview before serializing the visible draft.
              const committed = updateComposerDrafts([selectedKey], (current) => ({ ...current }), true)
              if (committed) focusComposer(selectedKey)
              return committed
            }}
            onCancelSentMessage={() => {
              if (!selectedKey) return
              const history = composerHistoryRef.current[selectedKey]
              if (!history) return
              setComposerForKey(selectedKey, history.draft, false, history.draftPastes)
              focusComposer(selectedKey)
            }}
            sessionActions={selected ? [
              { label: 'Skills', onClick: () => openSessionResources('skills') },
              { label: 'MCP servers', onClick: () => openSessionResources('mcp') },
              { label: 'Rename', onClick: () => setRenameOpen(true), disabled: !selectedComputerOnline },
              { label: selectedNotificationsMuted ? 'Unmute notifications' : 'Mute notifications', onClick: () => void toggleSelectedSessionMute(), disabled: mutingSession },
              ...(selected.provider !== 'claude' && selected.executionMode === 'sdk' && selectedProviderCapability?.supportsTmuxMigration
                ? [{ label: 'Move session to tmux', onClick: () => void moveSelectedSessionToTmux(), disabled: movingToTmux || selectedLifecycleBlocked }] : []),
              { label: 'Restart', onClick: () => void restartSelectedSession(), disabled: restarting || selectedRestartBlocked },
              ...(selectedShowsRecovery
                ? [{ label: 'Recover conversation', onClick: () => void recoverSelectedConversation(), disabled: !selectedCanRecover || recovering }] : []),
              { label: 'Clear conversation', onClick: () => void clearSelectedConversation(), disabled: clearing || selectedLifecycleBlocked },
              { label: 'Close session', onClick: () => requestSessionClose(), disabled: selectedClosing || !selectedComputerOnline },
            ] : undefined}
          />
        ) : null}
      </main>

      <DesktopPanel
        enabled={v2Desktop}
        active={activeTab}
        oracleAvailable={oracleIndicator.available}
        oracleHost={setOracleHost}
        expanded={knowledgeMode === 'expanded'}
        onSelect={selectPanelTab}
        onHide={() => hideSidePanel()}
        onExpand={() => toggleKnowledgeExpanded()}
      >
      <aside
        aria-label="Session knowledge"
        className="knowledge-panel"
        data-document-open={Boolean(knowledgeFile)}
        hidden={knowledgeMode === 'hidden'}
        id="knowledge-panel"
        ref={knowledgePanelRef}
        tabIndex={-1}
      >
        {v2Desktop ? knowledgeTree : <header className="knowledge-panel__header">
          <BookOpen aria-hidden="true" size={16} />
          <div className="knowledge-panel__title">
            <strong>Knowledge</strong>
            <small title={activeRoot?.path}>
              {displayedKnowledgeRoot
                ? `${displayedKnowledgeRoot.name} · ${displayedKnowledgeRoot.computerName}`
                : 'Add a root to read files beside this session'}
            </small>
          </div>
          <button
            aria-label="Show files"
            className="icon-button knowledge-panel__files"
            onClick={() => openSidebar('knowledge')}
            type="button"
          >
            <FolderOpen size={16} />
            <span>Files</span>
          </button>
          <button
            aria-label="New knowledge root"
            className="icon-button"
            onClick={() => beginRootCreation()}
            type="button"
          >
            <Plus size={16} />
          </button>
          <button
            aria-label={
              knowledgeMode === 'expanded'
                ? 'Minimize knowledge panel'
                : 'Expand knowledge panel'
            }
            aria-pressed={knowledgeMode === 'expanded'}
            className={`icon-button ${
              knowledgeMode === 'expanded' ? 'icon-button--active' : ''
            }`}
            onClick={() => toggleKnowledgeExpanded()}
            title={shortcutKeys('expandKnowledge')}
            type="button"
          >
            {knowledgeMode === 'expanded' ? (
              <Minimize2 size={16} />
            ) : (
              <Maximize2 size={16} />
            )}
          </button>
          {/* Knowledge covers the conversation, and its Oracle bubble,
              whenever it is expanded, and on a phone whenever it is open;
              CSS hides this copy where the conversation is still in view. */}
          <OracleButton
            className="knowledge-panel__oracle"
            compact
            indicator={oracleIndicator}
            onToggle={toggleOracle}
            open={oracleOpen}
            shortcutLabel={shortcutKeys('toggleOracle')}
          />
          <button
            aria-label="Close knowledge panel"
            className="icon-button"
            onClick={closeKnowledgePanel}
            title={shortcutKeys('toggleKnowledge')}
            type="button"
          >
            <X size={16} />
          </button>
        </header>}
        <div className="knowledge-panel__body">
          <div className="knowledge-panel__reader">
            {sessionRootSwitching && !sessionKnowledgeRoot.error ? (
              <div className="knowledge-reader knowledge-reader--empty">
                <LoaderCircle aria-hidden="true" size={26} />
                <h3>Opening this session's Knowledge</h3>
                <p>The previous session's document stays separate.</p>
              </div>
            ) : sessionRootUnavailable || sessionRootUnassigned || (selected && !sessionRootReady) ? (
              <div className="knowledge-reader knowledge-reader--empty knowledge-reader--unassigned">
                {sessionRootUnavailable ? <WifiOff aria-hidden="true" size={28} /> : <FolderOpen aria-hidden="true" size={28} />}
                <h3>{sessionRootUnavailable
                  ? 'Your Knowledge folder is still saved'
                  : sessionKnowledgeRoot.error
                    ? 'Could not load the session root'
                    : 'Give this session a place to read'}</h3>
                {/* A notice already says why the hub didn't answer; the heading says what failed. */}
                {sessionKnowledgeRoot.error && !sessionRootUnavailable && repeatsNotice(sessionKnowledgeRoot.error) ? null : (
                  <p>{sessionRootUnavailable
                    ? 'The folder is no longer available in this library. Choose another root or retry without replacing its saved reference.'
                    : sessionKnowledgeRoot.error || 'Use the current working folder or choose a folder already in Knowledge.'}</p>
                )}
                {displayedKnowledgeRoot ? (
                  <p className="knowledge-root-location">{displayedKnowledgeRoot.computerName}<br />{displayedKnowledgeRoot.path}</p>
                ) : selected ? (
                  <p className="knowledge-root-location">{selected.computerName}<br />{selected.cwd}</p>
                ) : null}
                <div className="knowledge-empty-actions">
                  <button className="primary-button" onClick={openRootPicker} type="button">Choose a session root</button>
                  {sessionRootUnavailable || sessionKnowledgeRoot.error ? (
                    <button className="secondary-button" onClick={() => void retrySessionKnowledge()} type="button">Retry saved root</button>
                  ) : null}
                </div>
                <p className="knowledge-reader__hint">Files stay on their computer. This does not change the agent's working directory.</p>
              </div>
            ) : activeRoot ? (
              <KnowledgeReader
                askUnavailableReason={knowledgeAskUnavailableReason}
                file={knowledgeFile}
                fragment={knowledgeFragment}
                key={`${activeRoot.id}:${knowledgeFile?.path || '.'}`}
                listing={knowledgeListing}
                loading={knowledgeLoading}
                mode={knowledgeMode}
                onLoadAsset={loadKnowledgeAsset}
                onAsk={askAboutKnowledgeFile}
                onShowFiles={() => openSidebar('knowledge')}
                onClose={closeKnowledgePanel}
                oracle={
                  !v2Desktop && <OracleButton
                    className="knowledge-reader__oracle"
                    compact
                    indicator={oracleIndicator}
                    onToggle={toggleOracle}
                    open={oracleOpen}
                    shortcutLabel={shortcutKeys('toggleOracle')}
                  />
                }
                sessionTitle={selected?.title}
                onOpenFolder={(path) => void openKnowledgeFolder(path)}
                onOpenFile={(path, fragment) =>
                  void openKnowledgeFile(path, undefined, false, fragment)
                }
                root={activeRoot}
              />
            ) : (
              <div className="knowledge-reader knowledge-reader--empty">
                <BookOpen size={26} />
                <p>
                  Add a knowledge root to read files from any computer beside
                  this session.
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
      </DesktopPanel>
      </ReaderWorkspace>

      {rootPicker ? (
        <DialogFrame
          title={rootPicker.session ? 'Choose a session root' : 'Choose a Knowledge folder'}
          eyebrow={rootPicker.session?.title || 'Knowledge library'}
          onClose={closeRootPicker}
          className="session-root-dialog session-root-dialog--chooser"
        >
          <p className="dialog-message">
            {rootPicker.session ? 'Only this session changes. Files and the working directory stay where they are.' : 'Browse a readable folder without creating a session.'}
          </p>
          {!rootPickerCurrent ? <p className="form-error" role="alert">The selected session changed. Close and reopen this chooser.</p> : null}
          {rootDialogError ? (
            <p className="form-error" role="alert">{rootDialogError}</p>
          ) : null}
          <KnowledgeRootChoices
            roots={roots}
            computers={computers}
            session={rootPicker.session}
            currentRootId={sessionKnowledgeRoot.binding?.rootId}
            currentRootPath={sessionKnowledgeBasePath}
            choice={rootChoice}
            disabled={rootPickerSaving || !rootPickerCurrent || (hasSelectedSession && !sessionRootReady)}
            onChoice={setRootChoice}
            onBrowse={() => beginRootCreation(undefined, rootPicker.revision ?? sessionKnowledgeRoot.binding?.revision)}
            onSaveRoot={(location) => void saveRootPickerFolder(location)}
            savingRoot={rootPickerSaving}
            onRemove={(root) => {
              setRootRemovalError(undefined)
              setRootRemovalTarget(root)
            }}
          />
          <div className="session-root-dialog__actions">
            <button className="secondary-button" onClick={closeRootPicker} type="button">Cancel</button>
            <button
              className="primary-button"
              disabled={rootPickerSaving || !rootPickerCurrent || !rootChoice || (hasSelectedSession && !sessionRootReady)}
              onClick={() => void applyRootChoice()}
              type="button"
            >
              {rootPickerSaving ? 'Saving...' : rootChoice?.kind === 'none' ? 'Unlink this session' : rootPicker.session ? 'Use for this session' : 'Open folder'}
            </button>
          </div>
        </DialogFrame>
      ) : null}
      {rootRemovalTarget ? (
        <DialogFrame
          title="Remove Knowledge folder?"
          eyebrow="Shared Knowledge library"
          onClose={() => setRootRemovalTarget(undefined)}
          className="session-root-dialog"
        >
          <p className="dialog-message">Remove <strong>{rootRemovalTarget.name}</strong> on {rootRemovalTarget.computerName} from Knowledge?</p>
          <p className="knowledge-root-location">{rootRemovalTarget.path}</p>
          <p className="dialog-message">Other sessions may use this root. Their saved references will become unavailable. The files will not be deleted.</p>
          {rootRemovalError ? <p className="form-error" role="alert">{rootRemovalError}</p> : null}
          <div className="session-root-dialog__actions">
            <button className="secondary-button" onClick={() => setRootRemovalTarget(undefined)} type="button">Keep folder</button>
            <button
              className="danger-button"
              disabled={removingRoot}
              onClick={() => {
                const root = rootRemovalTarget
                setRemovingRoot(true)
                setRootRemovalError(undefined)
                void removeRoot(root.id).then(() => {
                  setRootRemovalTarget(undefined)
                  setRootChoice((choice) => choice?.kind === 'root' && choice.rootId === root.id
                    ? undefined : choice)
                }).catch((caught: unknown) => {
                  setRootRemovalError(caught instanceof Error ? caught.message : String(caught))
                }).finally(() => setRemovingRoot(false))
              }}
              type="button"
            >
              {removingRoot ? 'Removing...' : 'Remove from Knowledge'}
            </button>
          </div>
        </DialogFrame>
      ) : null}

      {categoryDialog?.kind === 'create' ? (
        <CategoryNameDialog
          mode="create"
          onClose={() => setCategoryDialog(undefined)}
          onSubmit={(name) => createSessionCategory(name)}
        />
      ) : null}
      {categoryDialog?.kind === 'rename' && dialogCategory ? (
        <CategoryNameDialog
          initialName={dialogCategory.name}
          mode="rename"
          onClose={() => setCategoryDialog(undefined)}
          onSubmit={(name) => renameSessionCategory(dialogCategory.id, name)}
        />
      ) : null}
      {categoryDialog?.kind === 'delete' && dialogCategory ? (
        <DeleteCategoryDialog
          name={dialogCategory.name}
          onClose={() => setCategoryDialog(undefined)}
          onDelete={() => {
            setCategoryDialog(undefined)
            changeCategories(
              { type: 'delete', categoryId: dialogCategory.id },
              `Could not delete ${dialogCategory.name}`,
              `Deleted ${dialogCategory.name}; its sessions are under their computers`,
            )
          }}
          sessions={dialogCategory.sessions.length}
        />
      ) : null}

      {closeRequestSession ? (
        <CloseSessionDialog
          openForks={sessions.filter((session) => session.isOpen && !session.closedAt &&
            session.computerId === closeRequestSession.computerId && session.forkedFrom?.sessionId === closeRequestSession.id).length}
          onCancel={() => setCloseRequest(undefined)}
          onCloseSession={() => {
            setCloseRequest(undefined)
            void closeSelectedSession(closeRequestSession, false)
          }}
          onDelete={() => {
            setCloseRequest(undefined)
            void closeSelectedSession(closeRequestSession, true)
          }}
          recoverable={keepsClosedSessions(closeRequestSession)}
          session={closeRequestSession}
        />
      ) : null}
      {recentlyClosedOpen ? (
        <RecentlyClosedDialog
          computers={computers}
          error={recentlyClosed.error}
          loading={recentlyClosed.loading}
          onClose={() => setRecentlyClosedOpen(false)}
          onDelete={deleteClosedSession}
          onReopen={reopenClosedSession}
          onRetry={() => void recentlyClosed.refresh()}
          sessions={recentlyClosed.sessions}
        />
      ) : null}
      <NewSessionDialog
        computers={computers}
        creationError={newSessionOpen ? sessionCreationError?.message : undefined}
        defaultComputerId={defaultComputerId}
        defaultRuntimes={defaultRuntimes}
        defaultSessionFolders={defaultSessionFolders}
        defaultBackend={newSessionBackend}
        onClose={closeNewSession}
        onCreating={v2Phone ? (creation, request) => {
          setSettingsOpen(false)
          setOracleOpen(false)
          startSessionCreation(creation, request)
        } : startSessionCreation}
        onCreated={v2Phone ? (session) => {
          setSettingsOpen(false)
          setOracleOpen(false)
          sessionReopened(session)
        } : sessionReopened}
        open={newSessionOpen}
      />
      {forkRequest ? (
        <ForkSessionDialog parent={forkRequest.parent} onSubmit={submitSessionFork} onClose={closeForkSession}
          contextSizes={computerProviders(forkRequest.computer).find((provider) => provider.id === 'copilot')
            ?.supportsForkContextTier === true} />
      ) : null}
      <StatuslineDialog
        onChange={setStatusline}
        onClose={() => setStatuslineOpen(false)}
        // The app's notices wait behind a dialog, in either UI.
        onDismissSettingsNotice={() => settingsClient.dismissNotice()}
        open={statuslineOpen}
        settings={statusline}
        settingsNotice={settingsNotice(settingsProfile)}
      />
      {selected ? (
        <BackgroundTasksDialog
          cancellingTaskId={
            cancellingBackgroundTask?.ownerKey === sessionKey(selected)
              ? cancellingBackgroundTask.taskId
              : undefined
          }
          // The dialog carries the sign-in notice itself; anything else is said here, the bar being behind it.
          error={backgroundTasksError?.key === sessionKey(selected)
            && !(signInExpired && backgroundTasksError.message === HUB_SIGN_IN_EXPIRED_MESSAGE)
            ? backgroundTasksError.message : undefined}
          loading={loadingBackgroundTasks}
          onAskToStop={askToStopBackgroundTask}
          onCancel={(taskId) => void cancelSelectedBackgroundTask(taskId)}
          onClose={() => setBackgroundTasksOpen(false)}
          onRefresh={() => refreshBackgroundTasks(selected)}
          open={backgroundTasksOpen}
          ownerKey={sessionKey(selected)}
          readTask={(taskId) => readBackgroundTask(selected.computerId, selected.id, taskId)}
          sessionTitle={selected.title}
          snapshot={
            selectedBackgroundTasks || {
              tasks: [],
              runningCount: 0,
              supported: selectedSupportsBackgroundTasks,
            }
          }
          stopActionsDisabled={Boolean(cancellingBackgroundTask)}
        />
      ) : null}
      <AppSettingsDialog
        onDisplayNameChange={(name) => saveSetting('displayName', name)}
        onComputerAdded={applyComputerAddReply}
        onComputerReconnected={applyComputerReconnectReply}
        onComputerReplaced={computerReplaced}
        onComputerRemoved={applyComputerRemoveReply}
        onCheckComputerConnections={checkComputerConnections}
        onOpenHostMonitor={hostMonitorView ? () => {
          setSettingsOpen(false)
          setSidebarOpen(false)
          setShellView('host')
        } : undefined}
        accentTheme={accentTheme}
        initialSection={settingsSection}
        onApplyUpdate={() => void applyPwaUpdate()}
        onAccentThemeChange={(next) => saveSetting('accent', next)}
        appearance={appearanceSetting}
        onAppearanceChange={(next) => saveSetting('appearance', next)}
        settingsSync={settingsProfile}
        // The app's notices wait behind a dialog, so classic App settings
        // shows this one itself; v2's Settings page leaves the bar in sight.
        settingsNotice={uiV2 ? undefined : settingsNotice(settingsProfile)}
        onDismissSettingsNotice={() => settingsClient.dismissNotice()}
        oracleResponseStyle={profile.oracleResponseStyle ?? 'balanced'}
        onOracleResponseStyleChange={(next) => saveSetting('oracleResponseStyle', next)}
        notificationScope={profile.notificationScope ?? 'all'}
        onNotificationScopeChange={(next) => saveSetting('notificationScope', next)}
        transcriptionOwner={profile.transcriptionOwner}
        onTranscriptionOwnerChange={(next) => saveSetting('transcriptionOwner', next)}
        conversationOwner={profile.conversationOwner}
        onConversationOwnerChange={(next) => saveSetting('conversationOwner', next)}
        schedulerAllowAllForOracle={profile.schedulerAllowAllForOracle === true}
        onSchedulerAllowAllForOracleChange={(next) => saveSetting('schedulerAllowAllForOracle', next)}
        onClose={closeAppSettings}
        computers={computers}
        defaultRuntimes={defaultRuntimes}
        defaultSessionFolders={defaultSessionFolders}
        onDefaultRuntimesChange={setDefaultRuntimes}
        onDefaultSessionFoldersChange={setDefaultSessionFolders}
        newSessionBackend={newSessionBackend}
        onNewSessionBackendChange={setNewSessionBackend}
        onShortcutsChange={setShortcutOverrides}
        onStatuslineChange={setStatusline}
        collapsedCategoryShows={sessionCategories.collapsedShows}
        collapsedCategoryShowsUnavailable={sessionCategories.available
          ? undefined
          : sessionCategories.unavailable ?? 'Waiting for the hub’s categories…'}
        onCollapsedCategoryShowsChange={(next) => void sessionCategories.changeCollapsedShows(
          next, 'Could not change what collapsed categories show')}
        railOrder={railOrderSetting}
        shortcutOverrides={shortcutOverrides}
        shortcuts={shortcuts}
        onUpdateReady={setUpdateRegistration}
        open={settingsOpen}
        statusline={statusline}
        updateRegistration={updateRegistration}
        updatingApp={updatingApp}
      />
      {shellView === 'notifications' && <NotificationPanel enabled={notificationPanel} notifications={notifications}
        onClose={closeShellView} onOpen={(record) => {
          const target = record.kind.startsWith('schedule.run.') ? readScheduleLink(record.url) : undefined
          if (target && schedulerView) { setScheduleLink(target); setShellView('scheduler') }
          else if (record.kind === 'oracle.message') { setOracleOpen(true); setShellView(undefined) }
          else if (record.sessionId && record.computerId && openManagedSession({ computerId: record.computerId, sessionId: record.sessionId })) setShellView(undefined)
        }} />}
      {shellView === 'host' && <HostMonitorView computers={computers} enabled={hostMonitorView}
        onClose={closeShellView} onOpenSession={(computerId, sessionId) => {
          if (openManagedSession({ computerId, sessionId })) setShellView(undefined)
        }} />}
      {shellView === 'scheduler' && <SchedulerView key={`${scheduleLink?.scheduleId ?? shellView}:${scheduleLink?.runId ?? ''}`} enabled={schedulerView} computers={computers}
        initialScheduleId={scheduleLink?.scheduleId} initialRunId={scheduleLink?.runId}
        onOpenOracle={oracleIndicator.available ? () => { setShellView(undefined); setOracleOpen(true) } : undefined}
        onClose={closeShellView} onOpenSession={(computerId, sessionId) => {
          if (openManagedSession({ computerId, sessionId })) setShellView(undefined)
        }} />}
      <RuntimeDialog
        onClose={() => setRuntimeOpen(false)}
        onConfigured={(session, announcement) => {
          setSessions((current) => upsertSession(current, session))
          setRuntimeOpen(false)
          if (announcement) {
            announceCategory(announcement)
          }
        }}
        open={runtimeOpen}
        session={selected}
        modelSwitch={switchesModelInPlace(selected, selectedProviderCapability)}
      />
      {bottomNotices ? (
        // A row of the shell's layout, not a layer over it. A dialog covers the
        // app; the notices wait behind it, keeping their place.
        <div
          className={`bottom-notices${errorsAboveKeyboard ? ' bottom-notices--above-keyboard' : ''}`}
          inert={modalOpen}
          ref={bottomNoticesRef}
        >
          {/* Everything else would fail the same way, so it hides what would repeat it. */}
          {signInExpired ? <SignInExpiredNotice onFocusLost={refocusLostQueueHold} /> : null}
          {shownConnectionNotice ? (
            <ConnectionNotice
              cause={shownConnectionNotice}
              key={shownConnectionNotice.kind}
              onFocusLost={refocusLostQueueHold}
              onRetry={() => reconnectHubRef.current()}
            />
          ) : null}
          {loadErrorShown ? (
            <ErrorNotice
              action={(
                <button
                  aria-label="Retry loading sessions"
                  className="primary-button"
                  onClick={() => {
                    setLoading(true)
                    clearSessionLoadError()
                    setSessionLoadAttempt((current) => current + 1)
                  }}
                  type="button"
                >
                  Retry
                </button>
              )}
              onFocusLost={refocusLostQueueHold}
            >
              {loadErrorShown}
            </ErrorNotice>
          ) : null}
          {errorShown ? (
            <ErrorNotice
              label="Dismiss error"
              onDismiss={() => setError(undefined)}
              onFocusLost={refocusLostQueueHold}
            >
              {errorShown}
            </ErrorNotice>
          ) : null}
          {creationErrorShown ? (
            <ErrorNotice
              label="Dismiss session creation error"
              onDismiss={() => setSessionCreationError(undefined)}
              onFocusLost={refocusLostQueueHold}
            >
              {creationErrorShown}
            </ErrorNotice>
          ) : null}
          {refusedCategoryMove && !signInExpired ? (
            // An expired sign-in is the whole story, and its own notice says it.
            <ErrorNotice label="Dismiss category error" onDismiss={dismissCategoryRefusal}>
              {refusedCategoryMove.message}
            </ErrorNotice>
          ) : null}
          {noticeToast === 'settings' ? (
            <SettingsNotice message={settingsNotice(settingsProfile)!} onDismiss={() => settingsClient.dismissNotice()} />
          ) : null}
          {noticeToast === 'update' ? (
            <div className="update-toast" role="status">
              <RefreshCw aria-hidden="true" className="update-toast__icon" size={16} />
              <span>An Agentic Remote update is ready.</span>
              <button
                className="primary-button"
                disabled={updatingApp}
                onClick={() => void applyPwaUpdate()}
                type="button"
              >
                {updatingApp ? 'Updating…' : 'Update now'}
              </button>
              <button
                aria-label="Dismiss update"
                className="update-toast__dismiss"
                onClick={() => setUpdateToastDismissed(true)}
                type="button"
              >
                <X size={16} />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      <RenameSessionDialog
        onClose={() => setRenameOpen(false)}
        onRenamed={(session) => {
          setSessions((current) => upsertSession(current, session))
          setRenameOpen(false)
        }}
        open={renameOpen}
        session={selected}
      />
      {cwdOpen && selected ? (
        <ChangeDirectoryDialog
          onChanged={(session) => {
            setSessions((current) => upsertSession(current, session))
            setCwdOpen(false)
          }}
          onClose={() => setCwdOpen(false)}
          session={selected}
        />
      ) : null}
      {workspaceOpen && selected ? (
        <WorkspaceDialog
          initialKind={workspaceInitialKind}
          initialPath={workspaceInitialPath}
          insertUnavailableReason={workspaceInsertUnavailableReason}
          key={`${selectedKey}:${selected.cwd}`}
          onClose={() => {
            setWorkspaceOpen(false)
            setWorkspaceInitialPath(undefined)
            setWorkspaceInitialKind(undefined)
          }}
          onInsert={(file, ask) => insertWorkspaceFile(selected, file, ask)}
          onMoved={(session) => {
            setSessions((current) => upsertSession(current, session))
            setWorkspaceOpen(false)
            setWorkspaceInitialPath(undefined)
            setWorkspaceInitialKind(undefined)
          }}
          session={selected}
        />
      ) : null}
      <SessionResourcesDialog
        lifetime={resourcesView ? knowledgeComputerLifetimes.current.get(resourcesView.computerId) || 0 : 0}
        registrationId={computers.find((computer) => computer.id === selected?.computerId)?.registrationId}
        onClose={closeSessionResources}
        online={selectedComputerOnline}
        session={selected}
        supported={selectedProviderCapability?.supportsSessionResources === true}
        view={resourcesView}
      />
      {addRootOpen ? (
        <AddKnowledgeRootDialog
          computers={computers}
          initialComputerId={addRootInitialLocation?.computerId}
          initialPath={addRootInitialLocation?.path}
          onClose={() => {
            rootCreationOwner.current = undefined
            promptForEmptyKnowledgeRoot.current = false
            setAddRootOpen(false)
            setAddRootInitialLocation(undefined)
          }}
          onCreate={createRoot}
        />
      ) : null}
      <ManagerAssistant
        repeatsNotice={repeatsNotice}
        connectionEpoch={0}
        scheduleProposalEpoch={scheduleProposalEpoch}
        controlRef={oracleControlRef}
        defaults={managerDefaults}
        onIndicatorChange={setOracleIndicator}
        onOpenChange={setOracleOpen}
        onOpenSession={openManagedSession}
        onOpenSettings={(getOpener) => {
          settingsOpener.current = getOpener
          setSettingsSection('settings-oracle-model')
          setSettingsOpen(true)
        }}
        onWidthChange={setOraclePanelWidth}
        open={oracleOpen}
        focusRequest={oracleFocusRequest}
        onRequestSessionFocus={v2Phone ? restoreSessionFocusFromOracle : focusActiveSessionComposer}
        panelHost={v2Desktop ? oracleHost : undefined}
        covered={oracleCovered}
        onPlacementChange={v2Desktop ? undefined : changeOraclePlacement}
        placement={effectiveOraclePlacement}
        placementShortcutLabel={shortcutKeys('toggleOracleDock')}
        preferredPlacement={oraclePlacement}
        reservedLeft={
          effectiveOraclePlacement === 'docked'
            ? oracleDockReservedLeft
            : navigationWidth
        }
        openSessions={sessions.filter((session) => session.isOpen !== false).length}
        subscribe={subscribeManager}
      />
      <DreamerRefreshOwner />
    </div>
    </SettingsPageNavigationContext.Provider>
  )
}

export default function App() {
  const [settingsClient] = useState(createSettingsProfileClient)
  return (
    <PreviewFeaturesProvider settingsClient={settingsClient}>
      <AppWorkspace settingsClient={settingsClient} />
    </PreviewFeaturesProvider>
  )
}
