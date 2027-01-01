import type {
  ChangeEventHandler,
  ClipboardEventHandler,
  ComponentProps,
  DragEventHandler,
  FormEventHandler,
  KeyboardEventHandler,
  ReactNode,
  RefObject,
} from 'react'
import type { DndContext, DragEndEvent } from '@dnd-kit/core'
import type { AgentProviderCapability, ManagedSession, QueuedPrompt, SlashCommand } from '../../shared/contracts'
import type { HeldQueue } from '../held-messages'
import type { QueueHoldAction } from './QueueHoldLine'
import type { SessionResourceTab } from '../session-resource-commands'
import type { ListeningLevelSource } from '../dictation/level'
import type { SessionReferenceTarget } from '../../shared/session-references'
import type { SessionMentions } from './use-session-mentions'

export type ComposerAttachment = {
  id: string
  ownerKey: string
  computerId: string
  sessionId: string
  migratedFrom?: string
  name: string
  size: number
  file?: File
  /** The session it is about, instead of a file: the hub writes the file. */
  reference?: SessionReferenceTarget & {
    /** The other titles that session has had since, which the draft may have it under. */
    mentionedAs?: string[]
  }
  /** Why the agent can read about that session, but not ask it. */
  summaryOnly?: string
  status: 'uploading' | 'attached' | 'failed'
  error?: string
  retryable?: boolean
  promptText?: string
}

export type ComposerDictation = {
  status: 'connecting' | 'listening' | 'finishing'
  seconds: number
  listeningLevel?: ListeningLevelSource
}

export type ComposerProps = {
  selected: ManagedSession
  selectedRetained: boolean
  selectedQueueHeadIsSteering: boolean
  selectedQueueAvailable: boolean
  foregroundTurnActive: boolean
  selectedComputerOnline: boolean
  supportsQueuedPromptDispatch: boolean
  providerCapability?: AgentProviderCapability
  queueActionId?: string
  sending: boolean
  editingQueuedPromptId?: string
  queuedEditUnconfirmed: boolean
  composer: string
  expandedComposer: string
  uploadingFile: boolean
  /** That is only a reference of this draft, which keeps no file from being attached. */
  onlyReferencePending?: boolean
  transcribing: boolean
  deliveryUncertain: boolean
  composerStorageError?: string
  acceptanceReceiptMissing: boolean
  missingAcceptanceOwners: string[]
  askingAside: boolean
  sideQuestionPanel: ReactNode
  /** A status of the session's own, such as a fork, shown above the message box. */
  notice?: ReactNode
  /** The row that offers the text of a recording its page did not finish. */
  unfinishedRecording?: ReactNode
  sideQuestionHasEntries: boolean
  sideQuestionDraft?: string
  sideQuestionPending: boolean
  showCommandMenu: boolean
  commandSuggestions: SlashCommand[]
  selectedCommandIndex: number
  /** The sessions offered while an `@` is typed. */
  mentions?: SessionMentions & { stateLabel: (session: ManagedSession) => string }
  selectedAttachments: ComposerAttachment[]
  recording: boolean
  recordingSeconds: number
  /** Live dictation into this composer, while it runs. */
  dictation?: ComposerDictation
  cancelling: boolean
  readonlyResourceCommand?: { tab: SessionResourceTab; filter: string }
  composerDraftRecovered: boolean
  phoneEnterCreatesNewline: boolean
  composerRef: RefObject<HTMLTextAreaElement | null>
  audioInputRef: RefObject<HTMLInputElement | null>
  sensors: ComponentProps<typeof DndContext>['sensors']
  attachmentSize: (size: number) => string
  recordingDuration: (seconds: number) => string
  compactTokens: (tokens: number) => string
  onQueueDragEnd: (event: DragEndEvent) => void
  onEditQueuedPrompt: (prompt: QueuedPrompt) => void
  onRemoveQueuedPrompt: (promptId: string) => void
  onDiscardUnconfirmed: () => void
  /** Answers a held queue (#1052), naming the failure it answers. */
  onResolveQueueHold: (action: QueueHoldAction, failedAt: string) => void
  /** The hold line went away, or was replaced, while it had focus. */
  onQueueHoldFocusLost?: () => void
  /** Lets go of the queue the Stop at `stoppedAt` holds (#1170). */
  onReleaseQueueStop?: (stoppedAt: string) => void
  /** The session's computer can skip a failed message. */
  queueHoldSkip?: boolean
  /** The message box holds this failure's copy, so its Send is the answer. */
  queueHoldInBox?: boolean
  /** A queued item of this session is on its way to it, from this window. */
  queuedDispatching?: boolean
  /** The open on-screen keyboard hides the held queue's line or #1127's. */
  holdLineHidden?: boolean
  onSaveQueuedPromptEdit: () => void
  onCancelQueuedPromptEdit: () => void
  onDragOver: DragEventHandler<HTMLDivElement>
  onDrop: DragEventHandler<HTMLDivElement>
  onSelectCommand: (command: SlashCommand) => void
  onRetryAttachment: (attachment: ComposerAttachment) => void
  onRemoveAttachment: (attachment: ComposerAttachment) => void
  onBeforeInput: FormEventHandler<HTMLTextAreaElement>
  onCut: ClipboardEventHandler<HTMLTextAreaElement>
  onChange: ChangeEventHandler<HTMLTextAreaElement>
  onKeyDown: KeyboardEventHandler<HTMLTextAreaElement>
  onPaste: ClipboardEventHandler<HTMLTextAreaElement>
  onFileChange: ChangeEventHandler<HTMLInputElement>
  onStopRecording: (discard?: boolean) => void
  onStopDictation?: () => void
  onCancelDictation?: () => void
  onSubmitSideQuestion: () => void
  onStopSession: () => void
  onOpenAttachmentInput: () => void
  onStartRecording: () => void
  onSubmitMessage: (enqueue?: boolean) => void
  onOpenRuntime: () => void
  sessionActions?: { label: string; onClick: () => void; disabled?: boolean }[]
  onRecallSentMessage: (id: string) => void
  onCancelSentMessage: () => void
  onUseSentMessage: () => boolean
  /** Reads the page of messages before the ones the session holds. */
  onLoadEarlierMessages?: () => void
  loadingEarlierMessages?: boolean
  /**
   * The session is still being started: what is sent is held for it, and
   * what needs the session itself, such as attaching a file, waits.
   */
  startingSession?: boolean
  /** Messages held until the session can take them, and what can be done with them. */
  heldQueue?: HeldQueue
  onEditHeldMessage?: (id: string) => void
  onRemoveHeldMessage?: (id: string) => void
  onRetryHeldMessages?: () => void
}
