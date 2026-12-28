import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { TERMINAL_STARTUP_TIMEOUT_MS } from '../shared/terminal-timing.js'
import { lstat, readFile, readlink, realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { isDeepStrictEqual, promisify } from 'node:util'
import stringWidth from 'string-width'
import {
  findActiveCopilotProcesses,
  isDirectCopilotSessionProcess,
  processStartTimeMs,
} from './active-sessions.js'
import { hasCliCanaryProbeMarker } from './cli-canary.js'
import type { TerminalPlanDelivery } from './session-store.js'
import {
  isNativeTerminalApproval, terminalApprovalPresentation, terminalEventPermissionPrefix, type TerminalNativeApproval,
} from './terminal-approval-events.js'
import { tmuxNotInstalled } from './tmux-errors.js'
import { detachedTmuxCommand, execTmux, isTmuxSocketLabel, launchTmuxSocket, noServerOnTmuxSocket, tmuxSockets, tmuxTarget, tmuxTargetId, tmuxTargetSocket, type TmuxLaunchScope } from './tmux-socket-routing.js'
import { SessionPaneRoots, type SessionPaneRoot } from './host-telemetry/session-pane-roots.js'
import {
  isSessionScopeLauncher,
  sessionLaunchCommand,
  sessionScopeAvailable,
} from './session-scope.js'
import type {
  AgentMode,
  ConfigureRuntimeInput,
  PendingPermission,
  PendingUserInput,
  PlanApproval,
  RuntimeReasoningEffort,
  SessionRuntimeInfo,
} from '../shared/contracts.js'

// Refused before any key: nothing was typed, so the stale card is a conflict shown with its text (#1189).
function inactivePermission(beforeKey: boolean) {
  const error = new Error('The terminal permission request is no longer active')
  return beforeKey ? Object.assign(error, { statusCode: 409 }) : error
}

/** tmux's guard answered "changed": it sent none of the keys. */
class TerminalKeysNotSent extends Error {}

const execFileAsync = promisify(execFile)

/**
 * One field of the agent's structured form. Fields are tabs: a select is
 * driven by moving the cursor, a text field by replacing its contents. Moving
 * between text/checklist fields is Tab; a single-choice field needs Enter to
 * save its highlight and advance. Acceptance on the last field submits.
 */
export type TerminalFormStep =
  | { kind: 'select'; optionCount: number; index: number }
  // A checklist is not chosen but toggled, and what it is already showing is
  // the only thing that says which rows have to change. So it carries what was
  // chosen, and the rows to press are worked out against the screen.
  | { kind: 'checklist'; optionCount: number; selected: number[] }
  | { kind: 'text'; value: string }

/**
 * What identifies the form a reply is for. Field titles alone are not enough:
 * two requests can share a schema, so the question the CLI prints above them
 * is carried too.
 */
export interface TerminalFormIdentity {
  question: string
  fields: string[]
}

export interface TerminalFormReplyOptions {
  /**
   * When the reply must have settled, in epoch milliseconds. It covers waiting
   * behind other terminal work as well as the reply itself, so every step of
   * one answer can share it. Defaults to the form's field-scaled budget.
   */
  deadline?: number
}

/** What Copilot's event log says of the work a finished turn left behind. */
export interface BackgroundShellsEvidence {
  /** The turn is over, and no background agent is running. */
  turnOver: boolean
  /** A background shell is still running. */
  shellsRunning: boolean
}

export interface TerminalSendOptions {
  allowDuringAgentExecution?: boolean
  replaceExistingInput?: boolean
  /** Refuse, under the send lock, unless the agent is idle at its composer. */
  idleOnly?: boolean
  /**
   * Narrows allowDuringAgentExecution to Copilot waiting only for background
   * shells after its turn ended. Copilot cuts that row's status to fit, down
   * to nothing, so the row cannot tell the wait from other work. Under the
   * send lock, right before the paste and again right before Enter, `eventLog`
   * must find the turn over with no background agent, and a pane captured
   * after it must show a live prompt with nothing open over it, a footer
   * naming no other work and no background agents, and a busy row only while
   * a shell is running; the terminal's owner is checked again after each
   * reading. Whatever stands in the way before the paste, a draft, dialog or
   * full-screen view included, is refused quietly: nothing was typed, so the
   * queued prompt waits at the head of its queue. With replaceExistingInput, a
   * draft is cleared instead, beside that wait only while the same evidence
   * holds before and after the clear and before the paste. A queue delivery's
   * key is chosen by `queueDelivery` instead.
   */
  backgroundShellsOnly?: { eventLog: () => Promise<BackgroundShellsEvidence> }
  /**
   * Set only by the queue's own message deliveries. Right before the key,
   * `shellEvidence` and then the pane choose it: Enter while the turn is over
   * with only shells running and the pane shows nothing more than that wait,
   * by both that reading and a second one (the log, then the pane) taken
   * after it, which decides; otherwise Ctrl+Q at a live prompt holding this
   * paste, otherwise nothing.
   * Every other send keeps Enter after the checks above.
   */
  queueDelivery?: { shellEvidence: () => Promise<BackgroundShellsEvidence> }
  /**
   * Runs synchronously immediately before each step that changes the pane's
   * input (clearing a draft, pasting), inside the send lock, so a caller can
   * refuse a send that stopped being allowed while the pane was being read.
   * Whatever it throws is rethrown with nothing typed.
   */
  confirm?: () => void
  /**
   * Reports the last confirmed composer frame only after submission succeeds,
   * with the key that was sent.
   */
  onSubmitted?: (working: boolean | undefined, key: SubmitKey) => void
}

export interface TerminalCancelOptions {
  /**
   * Whether Copilot's event log has a turn open. Asked only when the pane
   * neither offers the interrupt key nor shows an idle prompt it knows.
   */
  turnOpen?: () => Promise<boolean>
}

export interface TerminalLaunchOptions extends TmuxLaunchScope {
  /** Called after preflight, immediately before sending the creation command. */
  onLaunchAttempt?: () => void
}

export interface TerminalMcpRequest {
  requestId: string
  completed?: boolean
  toolName: string
  toolTitle?: string
  serverName: string
  serverDisplayName?: string
  args?: unknown
}

export type TerminalApprovalRequest = TerminalMcpRequest | TerminalNativeApproval
type ReadTerminalApprovals = () => Promise<readonly TerminalApprovalRequest[]>

export const TERMINAL_PLAN_REQUEST_PREFIX = 'terminal-plan:'
type TerminalPlanAction = 'interactive' | 'exit_only' | 'autopilot' | 'autopilot_fleet'
export interface TerminalPlanRequest {
  id: string
  markdown: string
  actions: readonly string[]
}
export interface TerminalPlanObservation {
  active?: TerminalPlanRequest
  priorPlans: readonly string[]
  completedInLatestTurn: ReadonlyMap<string, TerminalPlanRequest | undefined>
  terminalEnded: boolean
  delivery?: TerminalPlanDelivery
  deliveryLimitReached: boolean
}
interface TerminalPlanView {
  card: PendingUserInput
  nativeId?: string
}
type ReadTerminalPlan = () => Promise<TerminalPlanObservation>

export function isEventBackedTerminalPermission(permission: PendingPermission) {
  return isNativeTerminalApproval(permission) ||
    (permission.kind === 'mcp' && permission.requestId.startsWith('terminal-permission:'))
}

function nativeTerminalApprovalId(providerId: string): string {
  return terminalPermissionId([providerId], terminalEventPermissionPrefix)
}

export function terminalOnlyApproval(request: TerminalNativeApproval): PendingPermission | undefined {
  const presentation = terminalApprovalPresentation(request)
  if (!presentation || request.completed) return undefined
  return {
    requestId: nativeTerminalApprovalId(request.requestId),
    title: terminalApprovalTitle(presentation.title),
    kind: presentation.kind,
    answerInTerminal: true,
    options: [],
  }
}

interface TerminalApprovalDelivery {
  providerRequestId: string
}

export class TerminalApprovalDeliveryUncertain extends Error {
  readonly statusCode = 409
  readonly uncertainDelivery = true

  constructor(readonly providerRequestId: string, cause?: unknown) {
    super('tmux did not confirm delivery of the permission response. Check the Copilot terminal.', { cause })
  }
}

/**
 * What a relaunched Copilot starts on. A field given replaces the command
 * line's flag, `null` removes it, and one left out keeps the flag it had.
 */
export interface RelaunchRuntime {
  model?: string
  reasoningEffort?: RuntimeReasoningEffort | null
  contextTier?: 'default' | 'long_context' | null
  mode?: AgentMode | null
}

export interface TerminalSessionController {
  listSessionPaneRoots?(): Promise<SessionPaneRoot[]>
  create?(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions?: boolean,
    runtime?: SessionRuntimeInfo,
    options?: TerminalLaunchOptions,
  ): Promise<{ sessionName: string; windowId: string }>
  reopen?(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions?: boolean,
    runtime?: SessionRuntimeInfo,
  ): Promise<{ sessionName: string; windowId: string }>
  rename?(sessionId: string, title: string): Promise<boolean>
  configure?(
    sessionId: string,
    cwd: string,
    input: ConfigureRuntimeInput,
    /** What a failed change rolls back to; the command line otherwise. */
    current?: RelaunchRuntime,
  ): Promise<boolean>
  reset?(
    sessionId: string,
    replacementId: string,
    cwd: string,
    input: RelaunchRuntime | undefined,
    commitReplacement: () => Promise<void>,
  ): Promise<boolean>
  /** Starts `runtime` where given, the command line it was started with otherwise. */
  restart?(sessionId: string, cwd: string, runtime?: RelaunchRuntime): Promise<boolean>
  /** True only when a previously identified owner is confirmed gone. */
  ownerStopped?(sessionId: string): Promise<boolean>
  pendingPermission?(sessionId: string, readApprovals?: ReadTerminalApprovals): Promise<PendingPermission | undefined>
  pendingPlanApproval?(sessionId: string, read: ReadTerminalPlan): Promise<TerminalPlanView | undefined>
  forgetPlanApproval?(sessionId: string): void
  replyPlanApproval?(
    sessionId: string, requestId: string, action: TerminalPlanAction | 'cancel', read: ReadTerminalPlan,
    isCurrent: () => boolean, reserve: (nativeId: string) => Promise<unknown>,
    settle: (nativeId: string, disposition: 'submitted' | 'not-sent') => Promise<void>,
  ): Promise<'submitted' | 'uncertain'>
  replyPermission?(
    sessionId: string,
    request: PendingPermission,
    optionId: string,
    readApprovals?: ReadTerminalApprovals,
  ): Promise<boolean | TerminalApprovalDelivery>
  pendingUserInput?(
    sessionId: string,
    reference?: PendingUserInput,
    listedRequestId?: string,
    answeredRequestId?: string,
  ): Promise<PendingUserInput | undefined>
  replyUserInput?(
    sessionId: string,
    request: PendingUserInput,
    answer: string,
    wasFreeform: boolean,
    reference?: PendingUserInput,
  ): Promise<boolean>
  updateNotice?(sessionId: string): Promise<string | undefined>
  /**
   * Closes a prompt the agent is still showing. A structured form captures
   * every keystroke, so anything typed while it is open lands in its fields
   * instead of reaching the agent. When field titles are given, a form that
   * does not show them belongs to another request and is left alone.
   */
  dismissUserInput?(
    sessionId: string,
    form?: TerminalFormIdentity,
    action?: 'cancel' | 'decline',
    options?: TerminalFormReplyOptions,
  ): Promise<boolean>
  /**
   * Fills the structured form the agent is showing and submits it, so the
   * agent receives a real tool result instead of a follow-up message. The
   * field titles identify which form may be answered.
   */
  fillUserInputForm?(
    sessionId: string,
    steps: TerminalFormStep[],
    form: TerminalFormIdentity,
    options?: TerminalFormReplyOptions,
  ): Promise<boolean>
  has(sessionId: string): Promise<boolean>
  send(
    sessionId: string,
    content: string,
    enqueue: boolean,
    options?: TerminalSendOptions,
  ): Promise<boolean>
  sendWhenIdle?(
    sessionId: string,
    content: string,
    options?: Pick<TerminalSendOptions, 'queueDelivery' | 'onSubmitted' | 'confirm'>,
  ): Promise<boolean>
  cancel(sessionId: string, options?: TerminalCancelOptions): Promise<boolean>
  capture?(sessionId: string): Promise<string | undefined>
  canHandleStartupPrompt?(
    sessionId: string,
    pane: string,
  ): Promise<boolean>
  ownsStartupPrompt?(sessionId: string): boolean
  inputReady?(sessionId: string): Promise<boolean>
  resolveStartupPrompt?(sessionId: string): Promise<boolean>
  /**
   * Whether a prompt is already inside the controller for this session.
   *
   * Sending records itself only after it returns, so the stored status still
   * says idle while one is on its way in. This is the only reading that is
   * true at the moment more keystrokes would be added to the same pane.
   */
  sending?(sessionId: string): boolean
  /**
   * Starts Copilot the way `create` does, in a tmux session of its own at 80
   * columns, and resolves once the app can tell its prompt is ready. Rejects,
   * saying what the terminal showed, when it cannot.
   */
  probeStartup?(sessionId: string, cwd: string, signal?: AbortSignal): Promise<void>
  /**
   * Ends probes owned by this runtime's workspace directory and retired
   * session records, and returns their IDs after their processes exit.
   */
  endLeftoverProbes?(
    workspaces: string,
    ownsProbe: (id: string) => boolean,
    onRetired?: (id: string) => Promise<void>,
  ): Promise<string[]>
}

interface TerminalOwner {
  pid: number
  target: string
  rootPid: number
}

function matchesTerminalOwner(left: TerminalOwner, right: TerminalOwner): boolean {
  return left.target === right.target && left.pid === right.pid && left.rootPid === right.rootPid
}

interface TerminalApprovalBinding {
  owner: TerminalOwner
  subject: string
  providerId: string
  advertisedFrame?: string
  completedBeforePaint: ReadonlySet<string>
  cleared?: boolean
}

interface TerminalPlanBinding {
  owner: TerminalOwner
  request: TerminalPlanRequest
  frameId: string
  card: PendingUserInput
  cleared?: boolean
}

interface FormViewport {
  socket?: string
  window: string
  pane: string
  pid: number
  width: number
  height: number
  panes: number
  linked: number
  policy: string
  localPolicy: string
  clients: string
}

export class TerminalFormReplyError extends Error {
  readonly uncertainDelivery: boolean

  constructor(
    message: string,
    readonly outcome: 'not-submitted' | 'uncertain' | 'submitted',
    options?: ErrorOptions,
    readonly statusCode = 409,
  ) {
    super(message, options)
    this.name = 'TerminalFormReplyError'
    this.uncertainDelivery = outcome !== 'not-submitted'
  }
}

/** tmux refused to load text into a paste buffer, so nothing was typed. */
class TerminalPasteRefusedError extends Error {
  readonly statusCode = 422
  readonly uncertainDelivery = false

  constructor() {
    super('The terminal did not accept this message, so nothing was typed. Shorten or edit it and try again.')
    this.name = 'TerminalPasteRefusedError'
  }
}

interface FormReplyProgress {
  readonly deadline: number
  started: boolean
  expired: boolean
  /** A key that can submit or dismiss the form may have reached the pane. */
  committed: boolean
  /** The form was seen to close, so only cleanup can still be running. */
  closed: boolean
  /**
   * tmux refused a value before any key was sent. Recorded before cleanup
   * starts, so neither cleanup nor the deadline can replace it.
   */
  refused?: TerminalPasteRefusedError
}

class FormReplyDeadlineError extends Error {
  constructor() {
    super('The terminal form reply timed out')
    this.name = 'FormReplyDeadlineError'
  }
}

const FORM_REPLY_NOT_SUBMITTED_TIMEOUT =
  'The terminal form reply timed out before it could be submitted. Nothing was submitted; try again.'

/**
 * Its fixed text says what to change; a cause would carry tmux's command line.
 * Nothing was typed, whatever happened while cleaning up.
 */
function formReplyRefused(refusal: TerminalPasteRefusedError): TerminalFormReplyError {
  return new TerminalFormReplyError(refusal.message, 'not-submitted', undefined, refusal.statusCode)
}

/** What a caller is told when a form reply's deadline passes first. */
function formReplyExpired(progress: FormReplyProgress): TerminalFormReplyError {
  if (progress.closed) {
    return new TerminalFormReplyError(
      'The terminal reply was submitted, but its cleanup did not finish within the time limit',
      'submitted',
    )
  }
  if (progress.committed) {
    return new TerminalFormReplyError(
      'The terminal reply timed out after it may have been submitted; do not resend it',
      'uncertain',
    )
  }
  if (progress.refused) return formReplyRefused(progress.refused)
  return new TerminalFormReplyError(
    progress.started
      ? FORM_REPLY_NOT_SUBMITTED_TIMEOUT
      : 'The terminal was busy with other work, so this reply timed out before it started. Nothing was submitted; try again.',
    'not-submitted',
  )
}

const terminalDraftConflictMessages = {
  'composer-unreadable': 'The terminal composer could not be read, so its text was not cleared.',
  'changed-before-clear': 'The terminal changed before its text could be cleared. The app draft was not sent.',
  'owner-changed-before-clear': 'The terminal owner changed before its text could be cleared. The app draft was not sent.',
  'owner-changed-after-clear': 'The terminal owner changed after its text was cleared. The app draft was not sent.',
  'clear-unconfirmed': 'The terminal clear was sent, but an empty composer could not be confirmed. The app draft was not sent.',
  'composer-not-ready': 'The terminal did not return to a readable composer before replacement. Nothing was cleared or pasted.',
  'unsent-text': 'The terminal already has unsent text or a pending paste. Review it there before sending another message.',
  'new-text': 'New terminal text appeared before the app draft could be sent. Nothing new was pasted.',
} as const

export type TerminalDraftConflict = keyof typeof terminalDraftConflictMessages

export class TerminalDraftConflictError extends Error {
  readonly statusCode = 409
  readonly uncertainDelivery = false
  readonly terminalDraftConflict = true
  /** Stable refusal reason; each conflict has its own message. */
  readonly reasonCode: `terminal-draft-conflict.${TerminalDraftConflict}`

  constructor(conflict: TerminalDraftConflict) {
    super(terminalDraftConflictMessages[conflict])
    this.name = 'TerminalDraftConflictError'
    this.reasonCode = `terminal-draft-conflict.${conflict}`
  }
}

function terminalSessionInUseError(pane: string): Error {
  return Object.assign(
    new Error(
      parseTerminalSessionInUse(pane)
        ? 'Copilot needs confirmation to resume this session. Choose Resume anyway or Go back in the permission card.'
        : 'Copilot says this session is already in use by another client or application. Close or resume it there before sending here.',
    ),
    { statusCode: 409, uncertainDelivery: false },
  )
}

/**
 * Marks a refusal made before anything was typed as one a queued prompt waits
 * out at the head of its queue, to be tried again once the prompt is free.
 */
function queuedDeliveryRefusal(error: Error): Error {
  return Object.assign(error, {
    statusCode: 409,
    uncertainDelivery: false,
    reasonCode: 'terminal-not-ready.queue',
  })
}

const MAX_FORM_VIEWPORT_WIDTH = 256
const MAX_FORM_VIEWPORT_HEIGHT = 256
const MIN_FORM_QUESTION_REFLOW_WIDTH = 128
const FORM_QUESTION_REFLOW_WIDTH_STEP = 16
const FORM_VIEWPORT_BASE_TIMEOUT_MS = 15_000
const FORM_VIEWPORT_ADDITIONAL_FIELD_TIMEOUT_MS = 2_500
const MAX_FORM_VIEWPORT_TIMEOUT_MS = 60_000
const REPLACEMENT_COMPOSER_TIMEOUT_MS = 30_000
// A loaded Copilot can take many seconds to draw a paste in its prompt, and
// Enter waits until it has: pressed sooner, it sends whatever the prompt held.
// The hub gives a node 210 s to answer a session request.
const PASTE_CONFIRMATION_TIMEOUT_MS = 30_000
// Polling slows down, and a confirmation is logged as slow, after this long.
const SLOW_PASTE_CONFIRMATION_MS = 5_000
// How often, and how far apart, a last reading that chooses no key is taken again.
const LAST_READING_RETRIES = 10
const LAST_READING_RETRY_MS = 50
// Copilot CLI 1.0.129 saves a longer paste to a file in its session and shows
// only a reference to it, which cannot be confirmed as this message (#1073).
// It counts UTF-8 bytes after turning each tab into four spaces.
const MAX_TERMINAL_MESSAGE_BYTES = 20 * 1024

export function assertTerminalMessageFits(content: string): void {
  const tabs = content.split('\t').length - 1
  if (Buffer.byteLength(content) + 3 * tabs > MAX_TERMINAL_MESSAGE_BYTES) {
    throw Object.assign(
      new Error('This message is too long for the terminal (limit 20 KB). Attach it as a file instead.'),
      { statusCode: 413, uncertainDelivery: false },
    )
  }
}
// Copilot holds its session until it has finished shutting down, a second or
// two after it is hung up on, and a Copilot started on a session still held
// asks whether to resume one "in use by another CLI or application".
// `respawn-pane -k` hangs up on the old process and starts the new one at the
// same moment, so a relaunch raced its predecessor's shutdown and could stop
// on that question about itself. The new command waits in the pane until the
// processes it replaces are gone; if one outlasts the wait, the new Copilot
// starts anyway and its own question guards the session.
const RELAUNCH_LABEL = 'agentic-remote-relaunch'
const RELAUNCH_EXIT_POLLS = 200
const RELAUNCH_EXIT_POLL_SECONDS = '0.05'
const REPLACEMENT_READY_FRAMES = 30
// A Copilot running this long is past the dialogs it opens as it starts, so a
// first message to it only needs its prompt seen steady once.
const SETTLED_OWNER_AGE_MS = 30_000
const SETTLED_READY_FRAMES = 2
// Give a settled working Copilot enough time to paint two stable composer
// frames, then release the send lock so AgentService can retain and retry it.
const SETTLED_STEER_READY_TIMEOUT_MS = 500
const PROBE_COLUMNS = 80
const PROBE_ROWS = 24
const PROBE_ANSWER_TIMEOUT_MS = 10_000
const PROBE_EXIT_TIMEOUT_MS = 10_000
const PROBE_SESSION_PREFIX = 'agentic-remote-canary-'

/** Whether every process has exited within the probe's exit timeout. */
async function waitForExit(pids: number[]): Promise<boolean> {
  const deadline = Date.now() + PROBE_EXIT_TIMEOUT_MS
  while (pids.some(processAlive)) {
    if (Date.now() >= deadline) return false
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return true
}

async function tmuxSessionExists(name: string, socket?: string): Promise<boolean> {
  return execTmux(['has-session', '-t', `=${name}`], { socket }).then(() => true, () => false)
}

// Ends a probe's tmux session and waits for its Copilot to go. A probe still
// running afterwards is a failure in its own right, whatever it found.
async function endProbeSession(name: string, pids: number[], socket?: string): Promise<string | undefined> {
  await execTmux(['kill-session', '-t', `=${name}`], { socket }).catch(() => undefined)
  if (await tmuxSessionExists(name, socket)) return `The probe's tmux session ${name} could not be ended`
  if (!(await waitForExit(pids))) return `The probe's Copilot was still running ${PROBE_EXIT_TIMEOUT_MS / 1000} s after its tmux session ended`
  return undefined
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}
// A second Ctrl+C soon after the first can reach a prompt that has just gone
// idle, where it is the first half of quitting.
const INTERRUPT_REPEAT_MS = 5_000
// Stop right after a submit waits this long for Copilot to show its turn.
const SUBMITTED_RECENTLY_MS = 2_000
const SUBMITTED_TURN_WAIT_MS = 1_500
const SUBMITTED_TURN_POLL_MS = 100

export function terminalFormReplyBudget(fieldCount: number): number {
  return Math.min(
    MAX_FORM_VIEWPORT_TIMEOUT_MS,
    FORM_VIEWPORT_BASE_TIMEOUT_MS +
      Math.max(0, fieldCount - 1) *
        FORM_VIEWPORT_ADDITIONAL_FIELD_TIMEOUT_MS,
  )
}

export class TmuxTerminalSessionController
  implements TerminalSessionController
{
  private readonly processPaneRoots = new SessionPaneRoots()
  private readonly operations = new Map<string, Promise<unknown>>()
  private readonly inputReadySessions = new Map<
    string,
    TerminalOwner
  >()
  private readonly automaticStartupSessions = new Map<
    string,
    { pid: number; target: string; rootPid: number }
  >()
  /** Owner identity observed without claiming that its composer is ready. */
  private readonly knownOwners = new Map<string, TerminalOwner>()
  private readonly approvalBindings = new Map<string, TerminalApprovalBinding>()
  private readonly planBindings = new Map<string, TerminalPlanBinding>()
  private creationQueue: Promise<void> = Promise.resolve()
  private readonly activeProcessCache = new Map<string | null | undefined, {
    expiresAt: number
    processes: ReturnType<typeof findActiveCopilotProcesses>
  }>()
  private readonly replacementComposerTimeoutMs =
    REPLACEMENT_COMPOSER_TIMEOUT_MS
  private readonly pasteConfirmationTimeoutMs = PASTE_CONFIRMATION_TIMEOUT_MS
  private readonly startupTimeoutMs = TERMINAL_STARTUP_TIMEOUT_MS
  private readonly settledOwnerAgeMs = SETTLED_OWNER_AGE_MS
  /** When Stop last sent each session Ctrl+C. */
  private readonly interruptedAt = new Map<string, number>()
  private readonly submittedAt = new Map<string, number>()
  /** Whether Copilot can be started in a systemd scope of its own. */
  private readonly sessionScope: () => Promise<boolean>

  constructor(
    options: { sessionScope?: () => Promise<boolean> } = {},
  ) {
    this.sessionScope = options.sessionScope ?? sessionScopeAvailable
  }

  listSessionPaneRoots(): Promise<SessionPaneRoot[]> {
    return this.processPaneRoots.listSessionPaneRoots()
  }

  async create(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions = true,
    runtime?: SessionRuntimeInfo,
    options?: TerminalLaunchOptions,
  ): Promise<{ sessionName: string; windowId: string }> {
    return this.launchWindow(
      sessionId,
      cwd,
      title,
      allowAllPermissions,
      runtime,
      false,
      options,
    )
  }

  async reopen(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions = true,
    runtime?: SessionRuntimeInfo,
  ): Promise<{ sessionName: string; windowId: string }> {
    return this.launchWindow(
      sessionId,
      cwd,
      title,
      allowAllPermissions,
      runtime,
      true,
    )
  }

  private launchWindow(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions: boolean,
    runtime: SessionRuntimeInfo | undefined,
    resumeExisting: boolean,
    options?: TerminalLaunchOptions,
  ): Promise<{ sessionName: string; windowId: string }> {
    const creation = this.creationQueue.then(() =>
      this.createWindow(
        sessionId,
        cwd,
        title,
        allowAllPermissions,
        runtime,
        resumeExisting,
        options,
      ),
    )
    this.creationQueue = creation.then(
      () => undefined,
      () => undefined,
    )
    return creation
  }

  async has(sessionId: string): Promise<boolean> {
    const owner =
      (await this.owner(sessionId)) ??
      (await this.owner(sessionId, undefined, true))
    if (!owner) return false
    this.knownOwners.set(sessionId, owner)
    return true
  }

  async ownerStopped(sessionId: string): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const readyOwner = this.inputReadySessions.get(sessionId)
      const automaticOwner = this.automaticStartupSessions.get(sessionId)
      const expected =
        readyOwner ?? automaticOwner ?? this.knownOwners.get(sessionId)
      if (!expected) return false
      const current =
        (await this.owner(sessionId, expected.target, true)) ??
        (await this.owner(sessionId, undefined, true))
      if (current) {
        this.knownOwners.set(sessionId, current)
        if (
          current.target === expected.target &&
          current.rootPid === expected.rootPid
        ) {
          const owners = readyOwner
            ? this.inputReadySessions
            : this.automaticStartupSessions
          owners.set(sessionId, current)
        }
        return false
      }
      if (!(await this.paneStopped(expected))) return false
      this.inputReadySessions.delete(sessionId)
      this.automaticStartupSessions.delete(sessionId)
      this.knownOwners.delete(sessionId)
      this.approvalBindings.delete(sessionId)
      this.forgetPlanApproval(sessionId)
      this.processPaneRoots.forget(sessionId)
      return true
    })
  }

  async probeStartup(
    sessionId: string,
    cwd: string,
    signal?: AbortSignal,
  ): Promise<void> {
    if (signal?.aborted) throw new Error('The probe was cancelled before it started')
    // A session of its own, so nothing appears among the windows people use,
    // and at the narrowest width Copilot's footer has broken at before.
    const name = `${PROBE_SESSION_PREFIX}${sessionId.slice(0, 8)}`
    const socket = await launchTmuxSocket()
    const copilot = process.env.COPILOT_BIN?.trim() || '/usr/local/bin/copilot'
    const command = await sessionLaunchCommand(
      [copilot, '--yolo', '--session-id', sessionId],
      this.sessionScope,
    )
    if (signal?.aborted) throw new Error('The probe was cancelled before it started')
    const [pane, panePid] = (await execTmux([
      'new-session', '-d', '-P', '-F', '#{pane_id}\t#{pane_pid}', '-s', name,
      '-x', String(PROBE_COLUMNS), '-y', String(PROBE_ROWS), '-c', cwd,
      '-e', 'COLORTERM=truecolor',
      ...detachedTmuxCommand(command),
    ], { socket })).stdout.trim().split('\t')
    const target = tmuxTarget(pane, socket)
    let owner: TerminalOwner | undefined
    let failure: Error | undefined
    try {
      // Cancelling ends the probes it can see, and one launched while it was
      // looking is not among them; this one ends itself instead.
      if (signal?.aborted) throw new Error('The probe was cancelled as it started')
      for (let attempt = 0; attempt < 100 && !owner; attempt += 1) {
        owner = await this.owner(sessionId, target)
        if (!owner) await new Promise((resolve) => setTimeout(resolve, 100))
      }
      if (!owner) throw new Error('Copilot did not start in its tmux session')
      this.automaticStartupSessions.set(sessionId, owner)
      let startup = await waitForTerminalStartup(owner.target, true)
      if (startup === 'action-required') {
        // The probe runs in a folder of its own, which Copilot asks to trust.
        // Answered the way a person would be offered it: for this session.
        const permission = await this.pendingPermission(sessionId)
        if (!permission || !isTerminalFolderTrustPermission(permission)) {
          throw new Error(
            permission
              ? `Copilot asked something the probe does not answer: ${permission.title}`
              : 'Copilot is showing a prompt the app does not recognise',
          )
        }
        if (!(await this.replyPermission(sessionId, permission, 'terminal:allow'))) {
          throw new Error('The folder-trust prompt could not be answered')
        }
        // Copilot takes a moment to act on the answer, and until it does the
        // prompt it answered is still on screen.
        const answered = Date.now() + PROBE_ANSWER_TIMEOUT_MS
        while ((await this.pendingPermission(sessionId))?.requestId === permission.requestId) {
          if (Date.now() > answered) throw new Error('The folder-trust prompt stayed open after it was answered')
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
        startup = await waitForTerminalStartup(owner.target, true)
      }
      if (startup !== 'ready') {
        throw new Error('Copilot is showing a prompt after folder trust was answered')
      }
    } catch (error) {
      const pane = await capturePane(target).catch(() => '')
      const shown = pane.split('\n').map((line) => line.trimEnd()).filter(Boolean).slice(-8).join('\n')
      failure = new Error(
        `${error instanceof Error ? error.message : String(error)}${shown ? `\n${shown}` : ''}`,
        { cause: error },
      )
    }
    this.inputReadySessions.delete(sessionId)
    this.automaticStartupSessions.delete(sessionId)
    this.knownOwners.delete(sessionId)
    this.approvalBindings.delete(sessionId)
    this.forgetPlanApproval(sessionId)
    this.processPaneRoots.forget(sessionId)
    // Copilot writes its session files as it shuts down, so they are only the
    // caller's to remove once it has gone.
    const pids = [Number(panePid), ...(owner ? [owner.pid, owner.rootPid] : [])]
      .filter((pid) => Number.isInteger(pid) && pid > 0)
    const leftBehind = await endProbeSession(name, pids, socket)
    if (leftBehind) {
      throw new Error(failure ? `${leftBehind}. ${failure.message}` : leftBehind, { cause: failure })
    }
    if (failure) throw failure
  }

  async endLeftoverProbes(
    workspaces: string,
    ownsProbe: (id: string) => boolean,
    onRetired?: (id: string) => Promise<void>,
  ): Promise<string[]> {
    const results = await Promise.allSettled((await tmuxSockets()).map(
      (socket) => this.endProbesOnSocket(workspaces, ownsProbe, onRetired, socket),
    ))
    return results.flatMap((result) => {
      if (result.status === 'rejected') throw result.reason
      return result.value
    })
  }

  private async endProbesOnSocket(
    workspaces: string,
    ownsProbe: (id: string) => boolean,
    onRetired?: (id: string) => Promise<void>,
    socket?: string,
  ): Promise<string[]> {
    const canonicalDirectory = async (directory: string) => {
      if (!path.isAbsolute(directory)) return undefined
      try {
        return await realpath(directory)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
        throw error
      }
    }
    const root = await canonicalDirectory(workspaces)
    if (!root) return []
    const workspaceName = (directory: string) => /^workspace-[a-z\d]{6}$/iu.test(path.basename(directory))
    const ownsWorkspace = async (id: string, startPath: string, currentPath: string) => {
      // Old tmux can omit pane_start_path. Never override a reported foreign
      // path; a marker is enough only with no path or a missing local workspace.
      const directory = startPath || currentPath
      if (!directory) return hasCliCanaryProbeMarker(root, id)
      const canonical = await canonicalDirectory(directory)
      if (canonical) {
        return canonical === root || (path.dirname(canonical) === root && workspaceName(canonical))
      }
      const missing = startPath || currentPath.replace(/ \(deleted\)$/u, '')
      if (!workspaceName(missing) || await canonicalDirectory(path.dirname(missing)) !== root) return false
      try {
        // A dangling symlink is still an entry, not a deleted workspace.
        await lstat(missing)
        return false
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        return hasCliCanaryProbeMarker(root, id)
      }
    }
    let listed = ''
    try {
      listed = (await execTmux([
        'list-panes', '-a', '-F', '#{session_name}\t#{pane_pid}\t#{pane_start_command}\t#{pane_start_path}\t#{pane_current_path}',
      ], { socket })).stdout
    } catch (error) {
      if (tmuxNotInstalled(error) || (await noServerOnTmuxSocket(error, socket))) return []
      throw error
    }
    const probes = new Map<string, { pids: number[]; sessionId?: string }>()
    for (const line of listed.split('\n')) {
      const [name, pid, command = '', startPath = '', currentPath = ''] = line.split('\t')
      if (!name?.startsWith(PROBE_SESSION_PREFIX)) continue
      const probe = probes.get(name) ?? { pids: [] }
      probe.pids.push(Number(pid))
      const id = /--session-id\s+([0-9a-f-]{36})(?:\s|$)/iu.exec(command)?.[1]
      if (id && name === `${PROBE_SESSION_PREFIX}${id.slice(0, 8)}` &&
          ownsProbe(id) && await ownsWorkspace(id, startPath, currentPath)) {
        probe.sessionId = id
      }
      probes.set(name, probe)
    }
    for (const [name, probe] of probes) {
      if (!probe.sessionId) continue
      const leftBehind = await endProbeSession(name, probe.pids, socket)
      if (leftBehind) throw new Error(leftBehind)
      await onRetired?.(probe.sessionId)
    }
    return [...probes.values()].flatMap((probe) => probe.sessionId ? [probe.sessionId] : [])
  }

  async rename(sessionId: string, title: string): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const target = await this.boundTarget(sessionId)
      if (!target) {
        return false
      }
      const windowName = safeWindowName(title)
      const currentName = (
        await execTmux([
          'display-message',
          '-p',
          '-t',
          target,
          '#{window_name}',
        ])
      ).stdout.trim()
      if (currentName === windowName) {
        return true
      }
      await execTmux([
        'set-option',
        '-w',
        '-t',
        target,
        'automatic-rename',
        'off',
      ])
      await execTmux(['rename-window', '-t', target, windowName])
      return true
    })
  }

  async configure(
    sessionId: string,
    cwd: string,
    input: ConfigureRuntimeInput,
    current?: RelaunchRuntime,
  ): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const resolvedCwd = await realpath(cwd)
      if (!(await stat(resolvedCwd)).isDirectory()) {
        throw new Error('Terminal working directory is not a folder')
      }
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      // A `/model` typed in Copilot leaves its command line on the old model.
      const originalCommand = current
        ? await copilotCommand(owner.pid, sessionId, current)
        : await processCommand(owner.pid)
      const originalCwd = await readlink(`/proc/${owner.pid}/cwd`)
      const command = await copilotCommand(owner.pid, sessionId, configuredRuntime(input))
      this.inputReadySessions.delete(sessionId)
      this.automaticStartupSessions.delete(sessionId)
      try {
        await this.relaunch(owner.target, resolvedCwd, command, [owner.pid])
        const nextOwner = await this.waitForNewOwner(
          sessionId,
          owner.pid,
          owner.target,
        )
        this.automaticStartupSessions.set(sessionId, {
          pid: nextOwner.pid,
          target: nextOwner.target,
          rootPid: nextOwner.rootPid,
        })
      } catch (error) {
        try {
          await this.relaunch(
            owner.target,
            originalCwd,
            originalCommand,
            await this.rollbackReplaced(owner),
          )
          const restoredOwner = await this.waitForNewOwner(
            sessionId,
            owner.pid,
            owner.target,
          )
          this.automaticStartupSessions.set(sessionId, {
            pid: restoredOwner.pid,
            target: restoredOwner.target,
            rootPid: restoredOwner.rootPid,
          })
        } catch (rollbackError) {
          throw new AggregateError(
            [error, rollbackError],
            'Runtime configuration failed and the terminal session could not be restored',
          )
        }
        throw error
      }
      return true
    })
  }

  async reset(
    sessionId: string,
    replacementId: string,
    cwd: string,
    input: RelaunchRuntime | undefined,
    commitReplacement: () => Promise<void>,
  ): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const resolvedCwd = await realpath(cwd)
      if (!(await stat(resolvedCwd)).isDirectory()) {
        throw new Error('Terminal working directory is not a folder')
      }
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      // What Restart would start, should the replacement fail.
      const originalCommand = input
        ? await copilotCommand(owner.pid, sessionId, input)
        : await processCommand(owner.pid)
      const originalCwd = await readlink(`/proc/${owner.pid}/cwd`)
      const command = await copilotCommand(owner.pid, replacementId, input)
      this.inputReadySessions.delete(sessionId)
      this.inputReadySessions.delete(replacementId)
      this.automaticStartupSessions.delete(sessionId)
      this.automaticStartupSessions.delete(replacementId)
      try {
        await this.relaunch(owner.target, resolvedCwd, command, [owner.pid])
        const nextOwner = await this.waitForNewOwner(
          replacementId,
          owner.pid,
          owner.target,
        )
        // The old provider history must still exist until this commit accepts
        // the replacement; otherwise the original command cannot recover it.
        await commitReplacement()
        this.automaticStartupSessions.set(replacementId, {
          pid: nextOwner.pid,
          target: nextOwner.target,
          rootPid: nextOwner.rootPid,
        })
      } catch (error) {
        this.inputReadySessions.delete(replacementId)
        this.automaticStartupSessions.delete(replacementId)
        try {
          await this.relaunch(
            owner.target,
            originalCwd,
            originalCommand,
            await this.rollbackReplaced(owner),
          )
          const restoredOwner = await this.waitForNewOwner(
            sessionId,
            owner.pid,
            owner.target,
          )
          this.automaticStartupSessions.set(sessionId, {
            pid: restoredOwner.pid,
            target: restoredOwner.target,
            rootPid: restoredOwner.rootPid,
          })
        } catch (rollbackError) {
          throw new AggregateError(
            [error, rollbackError],
            'Conversation clear failed and the original terminal session could not be restored',
          )
        }
        throw error
      }
      return true
    })
  }

  /**
   * Whether this exact pane and this exact process are both gone.
   *
   * Asked of the identities that were resolved before, not of the world in
   * general. Process discovery answers with nothing when it fails as well as
   * when there is nothing, and a surviving process that has become detached
   * from its pane's ancestry drops out of it too.
   */
  private async paneStopped(owner: {
    pid: number
    target: string
  }): Promise<boolean> {
    // The process first, and always. A pane that has gone says nothing about a
    // process that outlived it or was moved out of it.
    if (processIsAlive(owner.pid)) {
      return false
    }
    // The process has gone. Whether its pane is still there or not, the
    // session has stopped: a shell that outlives what it ran is not this
    // session running.
    return true
  }

  async restart(
    sessionId: string,
    cwd: string,
    runtime?: RelaunchRuntime,
  ): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      const command = runtime
        ? await copilotCommand(owner.pid, sessionId, runtime)
        : await processCommand(owner.pid)
      this.inputReadySessions.delete(sessionId)
      this.automaticStartupSessions.delete(sessionId)
      await this.relaunch(owner.target, cwd, command, [owner.pid])
      const nextOwner = await this.waitForNewOwner(
        sessionId,
        owner.pid,
        owner.target,
      )
      this.automaticStartupSessions.set(sessionId, {
        pid: nextOwner.pid,
        target: nextOwner.target,
        rootPid: nextOwner.rootPid,
      })
      return true
    })
  }

  async pendingUserInput(
    sessionId: string,
    reference?: PendingUserInput,
    listedRequestId?: string,
    answeredRequestId?: string,
  ): Promise<PendingUserInput | undefined> {
    const target = await this.boundTarget(sessionId)
    if (!target) {
      return undefined
    }
    const pane = (
      await execTmux([
        'capture-pane',
        '-J',
        '-p',
        '-t',
        target,
        '-S',
        '-80',
      ])
    ).stdout
    const parsed = parseTerminalQuestion(pane, reference)
    // A reply already in progress owns the same physical question, even when
    // the log would now change the kind of one of its rows.
    return parsed?.paneRequest && (
      parsed.paneRequest.requestId === answeredRequestId ||
      (parsed.paneRequest.requestId === listedRequestId &&
        parsed.rows.every((row, index) => (row === undefined) === (parsed.paneRows[index] === undefined)))
    )
      ? parsed.paneRequest
      : parsed?.request
  }

  async pendingPermission(
    sessionId: string,
    readApprovals?: ReadTerminalApprovals,
  ): Promise<PendingPermission | undefined> {
    const owner = await this.boundOwner(sessionId)
    if (!owner) {
      return undefined
    }
    const pane = (
      await execTmux([
        'capture-pane',
        '-J',
        '-p',
        '-t',
        owner.target,
        '-S',
        '-80',
      ])
    ).stdout
    const mcp = terminalMcpPermissionFrame(pane)
    const legacy = mcp ? undefined : parseNonMcpTerminalPermission(pane)
    const startupPrompt = legacy && (isTerminalFolderTrustPermission(legacy) || legacy.options[0]?.name === 'Resume anyway')
    if (!startupPrompt && (mcp || (readApprovals && readNativeApprovalMenu(pane)))) {
      const requests = await readApprovals?.() ?? []
      if (requests.some((request) => !request.completed)) {
        const current = this.bindTerminalApproval(sessionId, await this.captureApprovalInput(owner), owner, requests)
        if (current) {
          this.approvalBindings.set(sessionId, current.binding)
          return current.permission
        }
      }
      if (mcp || requests.some((request) => 'permissionRequest' in request && !request.completed)) return undefined
    }
    const binding = this.approvalBindings.get(sessionId)
    if (binding && !binding.cleared && matchesTerminalOwner(binding.owner, owner) && terminalInputReady(pane, true)) {
      const visible = await this.captureApprovalInput(owner)
      if (visible && terminalInputReady(visible, true)) binding.cleared = true
    }
    return legacy && isTerminalFolderTrustPermission(legacy) && legacy.title.includes('\n')
      ? (await this.folderTrustInPane(pane, owner))?.permission
      : legacy
  }

  private bindTerminalApproval(
    sessionId: string,
    pane: string | undefined,
    owner: TerminalOwner,
    requests: readonly TerminalApprovalRequest[],
  ): (TerminalApprovalSelection & { binding: TerminalApprovalBinding }) | undefined {
    if (!pane) return undefined
    const mcp = readTerminalMcpPermission(pane)
    const native = !mcp ? readNativeApprovalMenu(pane) : undefined
    const matches = requests.flatMap((request) => {
      const match = 'permissionRequest' in request ? matchNativeApproval(native, request) : matchMcpApproval(mcp, request)
      return match ? [{ request, ...match }] : []
    })
    const pending = matches.filter(({ request }) => !request.completed)
    if (pending.length !== 1) return undefined
    const { request, dialog, subject } = pending[0]
    const nativeRequest = 'permissionRequest' in request
    const previous = this.approvalBindings.get(sessionId)
    const sameOwner = previous && matchesTerminalOwner(previous.owner, owner)
    const advertised = nativeRequest && previous?.providerId === request.requestId ? previous.advertisedFrame : undefined
    if (advertised && (!sameOwner || advertised !== dialog.permission.requestId)) return undefined
    const binding: TerminalApprovalBinding = {
      owner, providerId: request.requestId,
      subject, advertisedFrame: advertised ?? (nativeRequest && dialog.keyGuard ? dialog.permission.requestId : undefined),
      completedBeforePaint: new Set(requests.filter((entry) => entry.completed).map((entry) => entry.requestId)),
    }
    const sameSubject = sameOwner && previous.subject === binding.subject
    // Ink can leave the old frame painted after the event log advances. A
    // different provider ID needs an intervening composer or another verified
    // dialog painted after the matching completion was already in the log.
    if (!sameSubject || previous.providerId !== binding.providerId) {
      if (sameSubject && !previous.cleared) return undefined
      const couldBeStale = matches.some(({ request }) => request.completed && !(
        sameOwner && (
          previous.completedBeforePaint.has(request.requestId) ||
          (sameSubject && previous.cleared && previous.providerId === request.requestId)
        )
      ))
      if (couldBeStale) return undefined
    }
    return {
      ...dialog,
      binding,
      permission: {
        ...dialog.permission,
        requestId: nativeRequest ? nativeTerminalApprovalId(request.requestId)
          : terminalPermissionId([dialog.permission.requestId, owner, request.requestId]),
        ...(dialog.keyGuard ? {} : { options: [], answerInTerminal: true as const }),
      },
    }
  }

  private async captureApprovalInput(owner: TerminalOwner): Promise<string | undefined> {
    const { stdout } = await execTmux([
      'display-message', '-p', '-t', owner.target, '#{pane_id}\t#{pane_pid}\t#{pane_in_mode}',
      ';', 'capture-pane', '-p', '-t', owner.target,
    ], { timeout: 2_000 })
    const endOfIdentity = stdout.indexOf('\n')
    if (endOfIdentity < 0 ||
        stdout.slice(0, endOfIdentity) !== `${tmuxTargetId(owner.target)}\t${owner.rootPid}\t0`) return undefined
    return stdout.slice(endOfIdentity + 1)
  }

  async pendingPlanApproval(sessionId: string, read: ReadTerminalPlan): Promise<TerminalPlanView | undefined> {
    const owner = await this.boundOwner(sessionId)
    if (!owner) {
      this.forgetPlanApproval(sessionId)
      return undefined
    }
    const capture = await this.captureApprovalInput(owner)
    const outline = capture ? readTerminalPlanFrame(capture) : undefined
    const frame = capture && outline ? readTerminalPlanMenu(capture, outline) : undefined
    const previous = this.planBindings.get(sessionId)
    const sameOwner = previous && matchesTerminalOwner(previous.owner, owner)
    if (!outline && capture && terminalInputReady(capture, true)) {
      if (sameOwner) previous.cleared = true
      return undefined
    }
    const { active: request, priorPlans, completedInLatestTurn, terminalEnded, delivery, deliveryLimitReached } = await read()
    if (!request) {
      if (!outline) return undefined
      const completedRepaint = frame && [...completedInLatestTurn].some(([id, completed]) => {
        const bound = sameOwner && previous.request.id === id ? previous : undefined
        return bound?.frameId === frame.id || matchesCompletedTerminalPlan(frame, completed ?? bound?.request)
      })
      if (completedRepaint ||
          (terminalEnded && sameOwner && !previous.cleared && previous.frameId === frame?.id)) return undefined
      return { card: terminalPlanCard(
        terminalPermissionId([owner, frame?.id ?? outline.heading, 'handoff'], TERMINAL_PLAN_REQUEST_PREFIX), '', [], {}, 'review-in-terminal',
      ) }
    }
    const cardId = terminalPermissionId([owner, request.id, request.markdown, request.actions], TERMINAL_PLAN_REQUEST_PREFIX)
    if (delivery?.nativeId === request.id) {
      return { nativeId: request.id, card: terminalPlanCard(cardId, request.markdown, [], {}, delivery.state) }
    }
    const matched = frame && matchTerminalPlan(frame, request)
    // Ink can repaint the previous menu even after the composer was seen.
    // Identical plan text cannot prove which request owns that frame.
    const previousMayBePainted = priorPlans.includes(request.markdown.trimEnd()) ||
      (sameOwner && previous.request.id !== request.id && previous.frameId === frame?.id)
    const clearedSameRequest = sameOwner && previous.cleared && previous.request.id === request.id
    if (!frame || !matched || previousMayBePainted || deliveryLimitReached || clearedSameRequest) {
      return { nativeId: request.id, card: terminalPlanCard(
        cardId, request.markdown, [], {}, 'review-in-terminal',
      ) }
    }
    const card = terminalPlanCard(cardId, request.markdown, matched.actions, matched.labels)
    if (sameOwner && isDeepStrictEqual(request, previous.request) && previous.frameId === frame.id) {
      return { nativeId: request.id, card: previous.card }
    }
    this.planBindings.set(sessionId, { owner, request, frameId: frame.id, card })
    return { nativeId: request.id, card }
  }

  forgetPlanApproval(sessionId: string): void {
    this.planBindings.delete(sessionId)
  }

  async replyPlanApproval(
    sessionId: string, requestId: string, action: TerminalPlanAction | 'cancel', read: ReadTerminalPlan,
    isCurrent: () => boolean, reserve: (nativeId: string) => Promise<unknown>,
    settle: (nativeId: string, disposition: 'submitted' | 'not-sent') => Promise<void>,
  ): Promise<'submitted' | 'uncertain'> {
    return this.serialize(sessionId, async () => {
      const entry = this.planBindings.get(sessionId)
      const changed = () => Object.assign(new Error('The active plan could not be verified. Review it in the Copilot terminal.'), { statusCode: 409 })
      if (!entry || entry.card.requestId !== requestId || entry.cleared) throw changed()
      const { owner } = entry
      const recheck = async (claimed = false) => {
        const matchesRequest = ({ active, priorPlans, delivery, deliveryLimitReached }: TerminalPlanObservation) =>
          isCurrent() && isDeepStrictEqual(active, entry.request) &&
          (delivery?.nativeId === entry.request.id) === claimed &&
          (claimed || !deliveryLimitReached) && !priorPlans.includes(entry.request.markdown.trimEnd())
        if (!matchesRequest(await read()) || !(await this.sameOwner(sessionId, owner))) throw changed()
        const pane = await this.captureApprovalInput(owner)
        const outline = pane && readTerminalPlanFrame(pane)
        const frame = pane && outline && readTerminalPlanMenu(pane, outline)
        const matched = frame && matchTerminalPlan(frame, entry.request)
        // The pane can stay byte-identical while the provider replaces its request.
        if (!matchesRequest(await read()) || this.planBindings.get(sessionId) !== entry ||
            !frame || !frame.guard || frame.id !== entry.frameId || !matched) throw changed()
        return { frame, guard: frame.guard, matched }
      }
      let verified = await recheck()
      let desired: number | undefined
      if (action !== 'cancel') {
        desired = verified.matched.actions.indexOf(action) + 1
        if (!desired) throw changed()
        const offset = desired - verified.frame.selected
        if (offset) {
          await this.sendApprovalKeys(owner, Array<'Up' | 'Down'>(Math.abs(offset)).fill(offset > 0 ? 'Down' : 'Up'), verified.guard)
          for (let attempt = 0; ; attempt += 1) {
            verified = await recheck()
            if (verified.frame.selected === desired) break
            if (attempt === 10) throw changed()
            await new Promise((resolve) => setTimeout(resolve, 30))
          }
        }
      }
      if (!isCurrent() || this.planBindings.get(sessionId) !== entry) throw changed()
      await reserve(entry.request.id)
      try {
        verified = await recheck(true)
        if (desired !== undefined && verified.frame.selected !== desired) throw changed()
        await this.sendApprovalKeys(owner, [action === 'cancel' ? 'Escape' : 'Enter'], verified.guard, entry.request.id)
      } catch (error) {
        if (error instanceof TerminalApprovalDeliveryUncertain) return 'uncertain'
        await settle(entry.request.id, 'not-sent')
        throw changed()
      }
      try {
        await settle(entry.request.id, 'submitted')
      } catch {
        return 'uncertain'
      }
      return 'submitted'
    })
  }

  private async sendApprovalKeys(
    owner: TerminalOwner,
    keys: Array<'Up' | 'Down' | 'Escape' | 'Enter'>,
    frameGuard: string,
    providerRequestId?: string,
  ) {
    const pane = tmuxTargetId(owner.target)
    if (!/^%\d+$/u.test(pane) || !Number.isSafeInteger(owner.rootPid)) {
      throw new Error('The terminal permission target could not be verified')
    }
    const paneGuard = `#{&&:#{==:#{pane_id},${pane}},#{&&:#{==:#{pane_pid},${owner.rootPid}},#{==:#{pane_in_mode},0}}}`
    const guard = `#{&&:${paneGuard},${frameGuard}}`
    // Send literal config bytes on stdin so displayed arguments do not enter
    // process argv or acquire any tmux command syntax.
    const literal = Array.from(Buffer.from(guard), (byte) => `\\${byte.toString(8).padStart(3, '0')}`).join('')
    const command = execTmux(['source-file', '-'], { socket: tmuxTargetSocket(owner.target), timeout: 2_000 })
    command.child.stdin?.on('error', () => undefined)
    command.child.stdin?.end(
      `if-shell -F -t ${pane} "${literal}" "send-keys -t ${pane} ${keys.join(' ')} ; display-message -p sent" "display-message -p changed"\n`,
    )
    let result: string
    try {
      result = (await command).stdout.trim()
    } catch (error) {
      if (providerRequestId) throw new TerminalApprovalDeliveryUncertain(providerRequestId, error)
      throw error
    }
    if (result === 'sent') return
    if (result !== 'changed' && providerRequestId) throw new TerminalApprovalDeliveryUncertain(providerRequestId)
    const text = 'The terminal changed or entered copy mode before keyboard input'
    throw result === 'changed' ? new TerminalKeysNotSent(text) : new Error(text)
  }

  private async folderTrustInPane(pane: string, owner: TerminalOwner) {
    const trust = readTerminalFolderTrust(pane)
    if (!trust) return undefined
    // Ink can omit the space at a word wrap. Only restore those spaces from
    // the owning process's directory when it matches every displayed row.
    const cwd = trust.folderLines.length > 1
      ? await readlink(`/proc/${owner.pid}/cwd`).catch(() => undefined)
      : undefined
    const folder = cwd && matchesRenderedFolder(cwd, trust.folderLines) ? cwd : trust.folderLines.join('\n')
    return { selected: trust.selected, permission: terminalFolderTrustPermission(folder) }
  }

  async updateNotice(sessionId: string): Promise<string | undefined> {
    const target = await this.boundTarget(sessionId)
    if (!target) {
      return undefined
    }
    // Only the visible pane matters; the status bar is repainted at its
    // bottom, so the scrollback would just carry stale notices.
    const pane = (
      await execTmux(['capture-pane', '-p', '-t', target])
    ).stdout
    return parseTerminalUpdateNotice(pane)
  }

  async replyPermission(
    sessionId: string,
    request: PendingPermission,
    optionId: string,
    readApprovals?: ReadTerminalApprovals,
  ): Promise<boolean | TerminalApprovalDelivery> {
    if (request.answerInTerminal) throw new Error('This permission must be answered in the Copilot terminal')
    return this.serialize(sessionId, async () => {
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      const capture = async () => (
        await execTmux([
          'capture-pane',
          '-J',
          '-p',
          '-t',
          owner.target,
          '-S',
          '-80',
        ])
      ).stdout
      if (isEventBackedTerminalPermission(request)) {
        const native = isNativeTerminalApproval(request)
        const expected = this.approvalBindings.get(sessionId)
        const recheck = async (beforeKey = false) => {
          const requests = await readApprovals?.() ?? []
          if (!(await this.sameOwner(sessionId, owner))) {
            throw inactivePermission(beforeKey)
          }
          const active = this.bindTerminalApproval(sessionId, await this.captureApprovalInput(owner), owner, requests)
          if (!active || active.permission.requestId !== request.requestId ||
              (native && (!expected?.advertisedFrame || expected.advertisedFrame !== active.binding.advertisedFrame ||
                expected.providerId !== active.binding.providerId || !matchesTerminalOwner(expected.owner, active.binding.owner)))) {
            throw inactivePermission(beforeKey)
          }
          return active
        }
        const active = await recheck(true)
        let typed = false
        const send = (keys: Array<'Up' | 'Down' | 'Escape' | 'Enter'>, guard: string, providerId?: string) =>
          this.sendApprovalKeys(owner, keys, guard, providerId).then(() => { typed = true }, (error: unknown) => {
            // Refused before the first key went out: nothing was typed (#1189).
            throw !typed && error instanceof TerminalKeysNotSent ? Object.assign(error, { statusCode: 409 }) : error
          })
        if (!active.keyGuard) throw new Error('The active terminal permission menu could not be verified immediately before input')
        if (optionId === 'terminal:stop') {
          await send(['Escape'], active.keyGuard, active.binding.providerId)
          return { providerRequestId: active.binding.providerId }
        }
        if (optionId !== 'terminal:allow' || active.allow === undefined) throw new Error('The selected permission option is not available')
        const offset = active.allow - active.selected
        let selected = active
        if (offset) {
          const keys = Array<'Down' | 'Up'>(Math.abs(offset)).fill(offset > 0 ? 'Down' : 'Up')
          await send(keys, active.keyGuard)
          // A redraw or ignored arrow must not submit a broader approval.
          for (let attempt = 0; ; attempt += 1) {
            selected = await recheck()
            if (selected.selected === selected.allow) break
            if (attempt === 10) throw new Error('The terminal allow-once selection could not be confirmed')
            await new Promise((resolve) => setTimeout(resolve, 30))
          }
        }
        if (!selected.keyGuard || !selected.selectedPlainYes) {
          throw new Error('The plain Yes row could not be verified immediately before input')
        }
        await send(['Enter'], selected.keyGuard, selected.binding.providerId)
        return { providerRequestId: active.binding.providerId }
      }
      const pane = await capture()
      const folderTrust = await this.folderTrustInPane(pane, owner)
      const current = folderTrust?.permission ?? parseNonMcpTerminalPermission(pane)
      if (!current || current.requestId !== request.requestId) {
        throw inactivePermission(true)
      }
      if (optionId === 'terminal:stop') {
        await execTmux(['send-keys', '-t', owner.target, 'Escape'])
        return true
      }
      const trustOnce = optionId === 'terminal:allow' || optionId === 'terminal:trust-once'
      if (!trustOnce && !(folderTrust && optionId === 'terminal:trust-always')) {
        throw new Error('The selected permission option is not available')
      }
      if (folderTrust) {
        const wanted = trustOnce ? 1 : 2
        const offset = wanted - folderTrust.selected
        if (offset) {
          // This menu wraps at either end; repeated Up presses cannot reset it.
          const keys = Array<string>(Math.abs(offset)).fill(offset > 0 ? 'Down' : 'Up')
          await execTmux(['send-keys', '-t', owner.target, ...keys])
          for (let attempt = 0; ; attempt += 1) {
            const active = await this.folderTrustInPane(await capture(), owner)
            if ((active && active.permission.requestId !== request.requestId) || attempt === 10) {
              throw new Error('The terminal folder-trust selection could not be confirmed')
            }
            if (active?.selected === wanted) break
            await new Promise((resolve) => setTimeout(resolve, 30))
          }
        }
        await execTmux(['send-keys', '-t', owner.target, 'Enter'])
        return true
      }
      for (let index = 0; index < (current.choiceCount || 2); index += 1) {
        await execTmux(['send-keys', '-t', owner.target, 'Up'])
        await new Promise((resolve) => setTimeout(resolve, 30))
      }
      await execTmux(['send-keys', '-t', owner.target, 'Enter'])
      return true
    })
  }

  async replyUserInput(
    sessionId: string,
    request: PendingUserInput,
    answer: string,
    wasFreeform: boolean,
    reference?: PendingUserInput,
  ): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      const captureQuestion = async () => (
        await execTmux([
          'capture-pane',
          '-J',
          '-p',
          '-t',
          owner.target,
          '-S',
          '-80',
        ])
      ).stdout
      const current = parseTerminalQuestion(await captureQuestion(), reference)
      if (!current || (current.request.requestId !== request.requestId && current.paneRequest?.requestId !== request.requestId)) {
        throw Object.assign(new Error('The terminal question is no longer active'), { statusCode: 409 })
      }
      const paneOnly = current.request.requestId !== request.requestId
      const rows = paneOnly ? current.paneRows : current.rows
      const row = rows.indexOf(wasFreeform ? undefined : answer)
      if (row < 0 && wasFreeform) {
        throw new Error('This question does not allow a freeform response')
      }
      if (row < 0) {
        throw new Error('The selected answer is not available')
      }
      // The pane again, as long as the same process still owns it.
      const reread = async () => {
        const latestOwner = await this.boundOwner(sessionId)
        return latestOwner?.target === owner.target &&
          latestOwner.pid === owner.pid && latestOwner.rootPid === owner.rootPid
          ? parseTerminalQuestion(await captureQuestion(), reference)
          : undefined
      }
      return await withTmuxBuffers(tmuxTargetSocket(owner.target), async (buffers) => {
        // Loaded before the first key: a refusal leaves the choices showing,
        // so the answer can be tried again.
        const buffer = wasFreeform ? await buffers.load('agentic-remote-answer', answer) : undefined
        // Another question with the same title can have replaced the choices
        // while the text loaded.
        if (buffer !== undefined && !sameTerminalQuestion(await reread(), current)) {
          throw new Error('The terminal text field could not be verified. Answer in the terminal.')
        }
        for (let index = 0; index < rows.length; index += 1) {
          await execTmux(['send-keys', '-t', owner.target, 'Up'])
          await new Promise((resolve) => setTimeout(resolve, 30))
        }
        for (let index = 0; index < row; index += 1) {
          await execTmux(['send-keys', '-t', owner.target, 'Down'])
          await new Promise((resolve) => setTimeout(resolve, 40))
        }
        const verified = await reread()
        if (buffer !== undefined) {
          if (!verified?.editable || verified.visibleQuestion !== current.visibleQuestion ||
              (verified.paneRows.length !== 1 && (verified.paneRequest?.requestId !== current.paneRequest?.requestId ||
                !verified.paneRequest || verified.focusedRow !== row))) {
            throw new Error('The terminal text field could not be verified. Answer in the terminal.')
          }
          await execTmux([
            'paste-buffer',
            '-p',
            '-d',
            '-b',
            buffer,
            '-t',
            owner.target,
          ])
          buffers.pasted(buffer)
        } else if (!verified || (paneOnly ? verified.paneRequest?.requestId : verified.request.requestId) !== request.requestId ||
            verified.focusedRow !== row || verified.editable) {
          throw new Error('The highlighted terminal choice could not be verified. Answer in the terminal.')
        }
        await execTmux(['send-keys', '-t', owner.target, 'Enter'])
        return true
      })
    })
  }

  async capture(sessionId: string): Promise<string | undefined> {
    const readyOwner = this.inputReadySessions.get(sessionId)
    const automaticOwner = this.automaticStartupSessions.get(sessionId)
    const expectedTarget = readyOwner?.target ?? automaticOwner?.target
    const owner = expectedTarget
      ? await this.owner(sessionId, expectedTarget)
      : undefined
    const target =
      owner?.target ?? (expectedTarget ? undefined : await this.target(sessionId))
    if (!target) {
      return undefined
    }
    try {
      return await captureTerminal(target, 200)
    } catch {
      return undefined
    }
  }

  async canHandleStartupPrompt(
    sessionId: string,
    pane: string,
  ): Promise<boolean> {
    const automaticOwner = this.automaticStartupSessions.get(sessionId)
    const owner = await this.owner(sessionId, automaticOwner?.target)
    return (
      owner !== undefined &&
      automaticOwner?.rootPid === owner.rootPid &&
      automaticOwner.target === owner.target &&
      isTerminalDesktopInstallPrompt(pane)
    )
  }

  ownsStartupPrompt(sessionId: string): boolean {
    return this.automaticStartupSessions.has(sessionId)
  }

  async inputReady(sessionId: string): Promise<boolean> {
    const owner = await this.boundOwner(sessionId, true)
    if (!owner) {
      return false
    }
    const pane = await capturePane(owner.target)
    return terminalInputReady(pane)
  }

  async resolveStartupPrompt(sessionId: string): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const readyOwner = this.inputReadySessions.get(sessionId)
      const automaticOwner = this.automaticStartupSessions.get(sessionId)
      const expectedTarget = automaticOwner?.target ?? readyOwner?.target
      let owner = await this.owner(sessionId, expectedTarget)
      if (
        owner &&
        readyOwner?.pid === owner.pid &&
        readyOwner.target === owner.target
      ) {
        return true
      }
      if (
        !owner &&
        expectedTarget
      ) {
        const freshOwner = await this.owner(sessionId, undefined, true)
        if (
          freshOwner &&
          automaticOwner?.target === freshOwner.target &&
          automaticOwner.rootPid === freshOwner.rootPid
        ) {
          owner = freshOwner
        } else if (freshOwner) {
          this.inputReadySessions.delete(sessionId)
          this.automaticStartupSessions.delete(sessionId)
          throw Object.assign(
            new Error(
              'The terminal session reopened in a different pane. Check it there before continuing startup.',
            ),
            { statusCode: 409 },
          )
        }
      }
      if (
        !owner ||
        automaticOwner?.rootPid !== owner.rootPid ||
        automaticOwner.target !== owner.target
      ) {
        return false
      }
      let validatedOwner = owner
      const validateOwner = async () => {
        const current = await this.owner(sessionId, owner.target, true)
        if (
          !current ||
          current.target !== owner.target ||
          current.rootPid !== owner.rootPid
        ) {
          throw Object.assign(
            new Error(
              'The terminal owner changed while its startup prompt was being resolved.',
            ),
            { statusCode: 409 },
          )
        }
        validatedOwner = current
      }
      const startup = await waitForTerminalStartup(
        owner.target,
        true,
        validateOwner,
      )
      if (startup !== 'ready') {
        return false
      }
      await validateOwner()
      this.inputReadySessions.set(sessionId, {
        pid: validatedOwner.pid,
        target: validatedOwner.target,
        rootPid: validatedOwner.rootPid,
      })
      this.automaticStartupSessions.delete(sessionId)
      return true
    })
  }

  async fillUserInputForm(
    sessionId: string,
    steps: TerminalFormStep[],
    form: TerminalFormIdentity,
    options?: TerminalFormReplyOptions,
  ): Promise<boolean> {
    return this.boundedFormReply(sessionId, form.fields.length, options, async (progress) => {
      const owner = await this.boundOwner(sessionId)
      if (
        !owner ||
        steps.length === 0 ||
        steps.length !== form.fields.length ||
        form.fields.length === 0 ||
        // Repeated titles make the focused field ambiguous, and the answer is
        // written per position, so the message path is used instead.
        new Set(form.fields).size !== form.fields.length
      ) {
        return false
      }
      return this.withFormViewport(sessionId, owner, form, progress, async ({ capture, press, load, paste }) => {
        // Loaded before the first key, so a refused value leaves the form as it was.
        const buffers = new Map<number, string>()
        for (const [position, step] of steps.entries()) {
          if (step.kind === 'text' && step.value) buffers.set(position, await load(step.value))
        }
        let pane = await capture()
        // A form being open says nothing about which request it belongs to. The
        // request that was answered may have closed and another opened in its
        // place, so the fields on screen have to be the ones being answered.
        if (
          !parseTerminalFormPrompt(pane) ||
          !terminalFormShowsFields(pane, form)
        ) {
          return false
        }
        // The steps are written from the first field onwards, but an attached
        // client can leave any field focused. Walking focus back with shift+tab
        // is what stops the answers landing one field over.
        for (let attempt = 0; attempt < form.fields.length; attempt += 1) {
          const active = parseTerminalFormActiveField(pane, form)
          if (active === 0) {
            break
          }
          if (active === undefined) {
            return false
          }
          await press('BTab', active)
          // The CLI repaints on its own schedule, so the move is waited for
          // rather than assumed: reading too early would see the old field and
          // send another shift+tab, overshooting the one being aimed at.
          for (let settle = 0; settle < 20; settle += 1) {
            await new Promise((resolve) => setTimeout(resolve, 100))
            pane = await capture()
            if (parseTerminalFormActiveField(pane, form) !== active) {
              break
            }
          }
        }
        if (parseTerminalFormActiveField(pane, form) !== 0) {
          return false
        }
        const commitKeys = terminalFormCommitKeys(steps.length, steps)
        for (const [position, step] of steps.entries()) {
          if (step.kind === 'checklist') {
            const ticked = terminalChecklistState(await capture(), step.optionCount)
            if (!ticked) {
              // An attached terminal may have changed which rows are ticked.
              return false
            }
            for (let index = 0; index <= step.optionCount; index += 1) {
              await press('Up', position)
              await new Promise((resolve) => setTimeout(resolve, 25))
            }
            const wanted = new Set(step.selected)
            const lastChange = ticked.reduce(
              (furthest, isTicked, index) =>
                wanted.has(index) === isTicked ? furthest : index,
              -1,
            )
            for (let index = 0; index <= lastChange; index += 1) {
              if (wanted.has(index) !== ticked[index]) {
                await press('Space', position)
                await new Promise((resolve) => setTimeout(resolve, 35))
              }
              if (index < lastChange) {
                await press('Down', position)
                await new Promise((resolve) => setTimeout(resolve, 35))
              }
            }
          } else if (step.kind === 'select') {
            // Normalise first so a changed default cannot shift the selection.
            for (let index = 0; index <= step.optionCount; index += 1) {
              await press('Up', position)
              await new Promise((resolve) => setTimeout(resolve, 25))
            }
            for (let index = 0; index < step.index; index += 1) {
              await press('Down', position)
              await new Promise((resolve) => setTimeout(resolve, 35))
            }
          } else {
            // Ctrl+U removes a prefilled default before the new text is pasted.
            await press('C-u', position)
            await new Promise((resolve) => setTimeout(resolve, 35))
            const buffer = buffers.get(position)
            if (buffer) {
              await paste(buffer, position)
              await new Promise((resolve) => setTimeout(resolve, 45))
            }
          }
          // A choice must be accepted before leaving it; text and checklist
          // values are already applied. The final acceptance submits the form.
          await press(commitKeys[position], position)
          await new Promise((resolve) => setTimeout(resolve, 90))
          if (position < steps.length - 1) {
            let arrived = false
            for (let attempt = 0; attempt < 20; attempt += 1) {
              pane = await capture()
              if (parseTerminalFormActiveField(pane, form) === position + 1) {
                arrived = true
                break
              }
              await new Promise((resolve) => setTimeout(resolve, 100))
            }
            if (!arrived) {
              return false
            }
          }
        }
        return submitTerminalForm(capture, (ms) =>
          new Promise((resolve) => setTimeout(resolve, ms)),
        )
      })
    })
  }

  async dismissUserInput(
    sessionId: string,
    form?: TerminalFormIdentity,
    action: 'cancel' | 'decline' = 'cancel',
    options?: TerminalFormReplyOptions,
  ): Promise<boolean> {
    if (form && form.fields.length > 0) {
      return this.boundedFormReply(sessionId, form.fields.length, options, async (progress) => {
        const owner = await this.boundOwner(sessionId)
        if (!owner) {
          return false
        }
        return this.withFormViewport(sessionId, owner, form, progress, async ({ capture, press }) => {
          await press(action === 'decline' ? 'C-d' : 'Escape')
          return submitTerminalForm(capture, (ms) =>
            new Promise((resolve) => setTimeout(resolve, ms)),
          )
        })
      })
    }
    return this.serialize(sessionId, async () => {
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      await execTmux([
        'send-keys',
        '-t',
        owner.target,
        action === 'decline' ? 'C-d' : 'Escape',
      ])
      return true
    })
  }

  /**
   * Runs one form reply against a single deadline that starts before it waits
   * behind other terminal work. The caller is answered by that deadline at the
   * latest, with an outcome taken from how far the reply got. The reply stops
   * sending keys once the deadline passes, and a viewport restoration it has
   * started keeps the session serialized until it finishes.
   */
  private boundedFormReply(
    sessionId: string,
    fieldCount: number,
    options: TerminalFormReplyOptions | undefined,
    operation: (progress: FormReplyProgress) => Promise<boolean>,
  ): Promise<boolean> {
    const progress: FormReplyProgress = {
      // A caller's deadline may shorten this reply's budget, never extend it.
      deadline: Math.min(
        options?.deadline ?? Infinity,
        Date.now() + terminalFormReplyBudget(fieldCount),
      ),
      started: false,
      expired: false,
      committed: false,
      closed: false,
    }
    const reply = this.serialize(sessionId, async () => {
      // A reply whose deadline passed while it was queued must never begin.
      if (progress.expired || Date.now() >= progress.deadline) {
        progress.expired = true
        throw formReplyExpired(progress)
      }
      progress.started = true
      return operation(progress)
    })
    return new Promise<boolean>((resolve, reject) => {
      const timer = setTimeout(() => {
        progress.expired = true
        reject(formReplyExpired(progress))
      }, Math.max(0, progress.deadline - Date.now()))
      reply.then(resolve, reject).finally(() => clearTimeout(timer))
    })
  }

  private async readFormViewport(owner: TerminalOwner): Promise<FormViewport> {
    const [geometry, policy, clients] = await Promise.all([
      execTmux([
        'display-message', '-p', '-t', owner.target,
        '#{window_id}\t#{pane_id}\t#{pane_pid}\t#{window_width}\t#{window_height}\t#{window_panes}\t#{window_linked}\t#{window-size}',
      ], { timeout: 2_000 }),
      execTmux(['show-options', '-wqv', '-t', owner.target, 'window-size'], { timeout: 2_000 }),
      execTmux([
        'list-clients', '-t', owner.target,
        '-F', '#{client_name}\t#{client_created}\t#{client_width}\t#{client_height}',
      ], { timeout: 2_000 }),
    ])
    const [window, pane, pid, width, height, panes, linked, effective] = geometry.stdout.trim().split('\t')
    const localPolicy = policy.stdout.trim()
    if (!/^@\d+$/.test(window) || !/^%\d+$/.test(pane) ||
        ![pid, width, height, panes, linked].every((value) => /^\d+$/.test(value)) ||
        !['manual', 'latest', 'largest', 'smallest'].includes(effective) ||
        !['', 'manual', 'latest', 'largest', 'smallest'].includes(localPolicy)) {
      throw new Error('Unable to identify the terminal window size and policy')
    }
    return {
      socket: tmuxTargetSocket(owner.target),
      window, pane, pid: Number(pid), width: Number(width), height: Number(height),
      panes: Number(panes), linked: Number(linked), policy: effective, localPolicy,
      clients: clients.stdout.trim().split('\n').sort().join('\n'),
    }
  }

  private async changeFormViewport(
    viewport: FormViewport,
    dimensions: Pick<FormViewport, 'width' | 'height'>,
    restore = false,
    policyOnly = false,
  ): Promise<void> {
    const expected = {
      window_id: viewport.window, pane_id: viewport.pane, pane_pid: viewport.pid,
      window_width: viewport.width, window_height: viewport.height,
      window_panes: 1, window_linked: 0, 'window-size': viewport.policy,
    }
    const guard = Object.entries(expected).map(([key, value]) => `#{==:#{${key}},${value}}`)
      .reduce((left, right) => `#{&&:${left},${right}}`)
    const policy = viewport.localPolicy
      ? `set-option -w -t ${viewport.window} window-size ${viewport.localPolicy}`
      : `set-option -wu -t ${viewport.window} window-size`
    const resize =
      `resize-window -t ${viewport.window} -x ${dimensions.width} -y ${dimensions.height}`
    const change = restore && policyOnly ? policy : `${resize}${restore ? ` ; ${policy}` : ''}`
    const result = await execTmux([
      'if-shell', '-F', '-t', viewport.pane, guard,
      `${change} ; display-message -p resized`,
      'display-message -p changed',
    ], { timeout: 2_000, socket: viewport.socket })
    if (result.stdout.trim() !== 'resized') {
      throw new Error('The terminal window changed before its size could be updated')
    }
  }

  private async withFormViewport(
    sessionId: string,
    owner: TerminalOwner,
    form: TerminalFormIdentity,
    progress: FormReplyProgress,
    operation: (controls: {
      capture: () => Promise<string>
      press: (key: string, field?: number) => Promise<void>
      /** Puts a value in a paste buffer; deleted once the operation ends. */
      load: (value: string) => Promise<string>
      paste: (buffer: string, field: number) => Promise<void>
    }) => Promise<boolean>,
  ): Promise<boolean> {
    let original: FormViewport | undefined
    let expanded: FormViewport | undefined
    let attempted = false
    let result = false
    let failure: unknown
    const processStart = async () => {
      const data = await readFile(`/proc/${owner.pid}/stat`, 'utf8')
      return data.slice(data.lastIndexOf(')') + 2).split(' ')[19]
    }
    const started = await processStart()
    // Checked immediately before every capture, resize, and keystroke, so a
    // reply whose deadline has passed can no longer change the terminal.
    const live = () => {
      if (progress.expired || Date.now() >= progress.deadline) throw new FormReplyDeadlineError()
    }
    const validateOwner = async () => {
      const current = await this.formOwner(sessionId, owner)
      if (!current || current.pid !== owner.pid || current.rootPid !== owner.rootPid ||
          await processStart() !== started) {
        throw new Error('The terminal owner changed while answering its form')
      }
    }
    const capture = async () => {
      live()
      await validateOwner()
      if (expanded && !sameViewport(await this.readFormViewport(owner), expanded)) {
        throw new Error('The terminal viewport changed while its form was being inspected')
      }
      return (await execTmux([
        'capture-pane', '-J', '-p', '-t', owner.target, '-S', '-40',
      ], { timeout: 2_000, maxBuffer: 1024 * 1024 })).stdout
    }
    const sameViewport = (left: FormViewport, right: FormViewport) =>
      Object.keys(left).every((key) => left[key as keyof FormViewport] === right[key as keyof FormViewport])
    const restoreViewport = async (previous: FormViewport, expected: FormViewport) => {
      await validateOwner()
      const current = await this.readFormViewport(owner)
      if (!sameViewport({ ...current, clients: expected.clients }, expected)) {
        throw new Error('Terminal sizing changed externally; the newer size or policy was not overwritten')
      }
      await validateOwner()
      // A newly sized attached client owns automatic dimensions. Relinquish
      // our manual override without forcing the old client dimensions back.
      await this.changeFormViewport(
        { ...expected, localPolicy: previous.localPolicy },
        { width: previous.width, height: previous.height },
        true,
        current.clients !== expected.clients && previous.policy !== 'manual',
      )
    }
    const validateInput = async (field?: number) => {
      if (expanded && !sameViewport(await this.readFormViewport(owner), expanded)) {
        throw new Error('The terminal size, layout, client, or policy changed while answering its form')
      }
      const pane = await capture()
      if (!terminalFormShowsFields(pane, form) ||
          (field !== undefined && parseTerminalFormActiveField(pane, form) !== field)) {
        throw new Error('The terminal is no longer showing the exact question and field being answered')
      }
      await validateOwner()
    }
    const sendInput = async (command: string, committing = false) => {
      const conditions = [
        `#{==:#{pane_id},${tmuxTargetId(owner.target)}}`,
        `#{==:#{pane_pid},${owner.rootPid}}`,
        ...(expanded ? [
          `#{==:#{window_id},${expanded.window}}`,
          `#{==:#{window_width},${expanded.width}}`,
          `#{==:#{window_height},${expanded.height}}`,
          '#{==:#{window_panes},1}',
          '#{==:#{window_linked},0}',
          '#{==:#{window-size},manual}',
        ] : []),
      ]
      live()
      if (committing) attempted = progress.committed = true
      const sent = await execTmux([
        'if-shell', '-F', '-t', owner.target,
        conditions.reduce((left, right) => `#{&&:${left},${right}}`),
        `${command} ; display-message -p sent`, 'display-message -p changed',
      ], { timeout: 2_000 })
      if (sent.stdout.trim() !== 'sent') {
        if (committing) attempted = progress.committed = false
        throw new Error('The terminal owner or viewport changed immediately before keyboard input')
      }
    }
    try {
      let pane = await capture()
      if (!terminalFormShowsFields(pane, form)) {
        const promptVisible = parseTerminalFormPrompt(pane)
        const clippedVertically =
          !promptVisible && hasClippedTerminalFormFooter(pane)
        const clippedHorizontally =
          promptVisible && (
            hasClippedTerminalFormTabs(pane, form) ||
            hasTerminalFormQuestionReflowCandidate(pane, form)
          )
        if (!clippedVertically && !clippedHorizontally) return false
        original = await this.readFormViewport(owner)
        if (
          original.panes !== 1 ||
          original.linked !== 0 ||
          original.pid !== owner.rootPid
        ) {
          return false
        }
        const width =
          clippedHorizontally && original.width < MAX_FORM_VIEWPORT_WIDTH
            ? MAX_FORM_VIEWPORT_WIDTH
            : original.width
        const height =
          clippedVertically && original.height < MAX_FORM_VIEWPORT_HEIGHT
            ? MAX_FORM_VIEWPORT_HEIGHT
            : original.height
        if (width === original.width && height === original.height) return false
        await validateOwner()
        if (!sameViewport(await this.readFormViewport(owner), original)) return false
        await validateOwner()
        live()
        expanded = {
          ...original,
          width,
          height,
          policy: 'manual',
          localPolicy: 'manual',
        }
        await this.changeFormViewport(original, expanded)
        for (let attempt = 0; attempt < 30; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 100))
          pane = await capture()
          if (
            terminalFormShowsFields(pane, form) ||
            (expanded.width < MAX_FORM_VIEWPORT_WIDTH &&
              hasTerminalFormQuestionReflowCandidate(pane, form))
          ) break
        }
        const reflowWidths = original.width <= MAX_FORM_VIEWPORT_WIDTH
          ? [MAX_FORM_VIEWPORT_WIDTH]
          : []
        for (
          let width = MAX_FORM_VIEWPORT_WIDTH - FORM_QUESTION_REFLOW_WIDTH_STEP;
          width >= Math.max(MIN_FORM_QUESTION_REFLOW_WIDTH, original.width);
          width -= FORM_QUESTION_REFLOW_WIDTH_STEP
        ) {
          reflowWidths.push(width)
        }
        for (const width of reflowWidths) {
          const previous: FormViewport | undefined = expanded
          if (!previous) throw new Error('The inspected terminal viewport is unavailable')
          if (terminalFormShowsFields(pane, form)) break
          if (width === previous.width) continue
          const questionReflow = hasTerminalFormQuestionReflowCandidate(pane, form)
          if (
            !parseTerminalFormPrompt(pane) ||
            (width === MAX_FORM_VIEWPORT_WIDTH
              ? !questionReflow && !hasClippedTerminalFormTabs(pane, form)
              : !questionReflow)
          ) break
          await validateOwner()
          if (!sameViewport(await this.readFormViewport(owner), previous)) {
            throw new Error(
              'The terminal viewport changed before its form could be widened',
            )
          }
          await validateOwner()
          live()
          const next: FormViewport = { ...previous, width }
          expanded = next
          await this.changeFormViewport(previous, next)
          for (let attempt = 0; attempt < 30; attempt += 1) {
            await new Promise((resolve) => setTimeout(resolve, 100))
            pane = await capture()
            if (
              terminalFormShowsFields(pane, form) ||
              (terminalBoxWrap(terminalControlLines(pane)).width === width &&
                hasTerminalFormQuestionReflowCandidate(pane, form))
            ) break
          }
        }
      }
      if (terminalFormShowsFields(pane, form)) {
        result = await withTmuxBuffers(tmuxTargetSocket(owner.target), async (buffers) => {
          const closed = await operation({
            capture,
            press: async (key, field) => {
              await validateInput(field)
              await sendInput(
                `send-keys -t ${tmuxTargetId(owner.target)} ${key}`,
                key === 'Escape' || key === 'C-d' ||
                  (key === 'Enter' && (field === undefined || field === form.fields.length - 1)),
              )
            },
            load: async (value) => {
              live()
              return await buffers.load('agentic-remote-form', value, { timeout: 2_000 }).catch((error: unknown) => {
                if (error instanceof TerminalPasteRefusedError && !attempted) progress.refused = error
                throw error
              })
            },
            paste: async (buffer, field) => {
              await validateInput(field)
              // -d: tmux deletes the text as it pastes it.
              await sendInput(`paste-buffer -p -d -b ${buffer} -t ${tmuxTargetId(owner.target)}`)
              buffers.pasted(buffer)
            },
          })
          // Before any cleanup, which can be slow, so a deadline reads it.
          progress.closed = closed
          return closed
        })
      }
    } catch (error) {
      failure = error
    } finally {
      if (original && expanded) {
        try {
          await restoreViewport(original, expanded)
        } catch (error) {
          failure = failure
            ? new AggregateError([failure, error], 'Form operation and terminal size restoration both failed')
            : error
        }
      }
    }
    if (progress.refused && !attempted && !result) throw formReplyRefused(progress.refused)
    if (failure || (attempted && !result)) {
      const outcome = result ? 'submitted' : attempted ? 'uncertain' : 'not-submitted'
      throw new TerminalFormReplyError(
        outcome === 'not-submitted' && failure instanceof FormReplyDeadlineError
          ? FORM_REPLY_NOT_SUBMITTED_TIMEOUT
          : `${result ? 'The terminal reply was submitted, but cleanup failed'
            : attempted ? 'The terminal reply may have been submitted; do not resend it'
              : 'The terminal form could not be safely answered'}: ${
            failure instanceof Error ? failure.message : 'completion was not confirmed'
          }`,
        outcome,
        failure ? { cause: failure } : undefined,
      )
    }
    return result
  }

  async cancel(
    sessionId: string,
    options: TerminalCancelOptions = {},
  ): Promise<boolean> {
    return this.serialize(sessionId, async () => {
      const owner = await this.boundOwner(sessionId)
      if (!owner) {
        return false
      }
      const target = owner.target
      const submitted = this.submittedAt.get(sessionId)
      const waitUntil = submitted !== undefined && performance.now() - submitted < SUBMITTED_RECENTLY_MS
        ? performance.now() + SUBMITTED_TURN_WAIT_MS
        : undefined
      for (;;) {
        const pane = await capturePane(target)
        if (readTerminalPlanFrame(pane)) {
          throw Object.assign(new Error('Review this plan in the Copilot terminal.'), { statusCode: 409 })
        }
        const controls = terminalBottomControlRegion(terminalControlLines(pane))
        const overlay = hasDismissibleTerminalOverlay(controls)
        const working = terminalControlsOfferInterrupt(controls.rows)
        const form = parseTerminalFormPrompt(pane)
        const formFooter = terminalFormFooterStart(controls.rows)
        const boxedFormFooter = formFooter !== undefined && (controls.framed ||
          controls.rows.slice(formFooter).some((row) => /^\s*[│┃]|[│┃]\s*$/u.test(row)))
        const userInput = hasTerminalQuestionFrame(pane) ||
          (form && formFooter !== undefined && !boxedFormFooter)
        const legacyPrompt = parseNonMcpTerminalPermission(pane) || isTerminalSessionInUsePrompt(pane)
        // Even before its event is logged, an approval is not a generic overlay.
        const ambiguous = !overlay && (isBoxedTerminalControlRegion(controls) || hasTerminalOverlayKeys(controls.rows) ||
          (form && !working))
        const unverified = !legacyPrompt && (hasUnverifiedApprovalControls(controls) || ambiguous)
        if (!userInput && (terminalMcpPermissionFrame(pane) || boxedFormFooter || unverified)) {
          throw Object.assign(new Error('The permission request could not be verified. Answer it in the terminal.'), { statusCode: 409 })
        }
        if (userInput || legacyPrompt || overlay) {
          await execTmux(['send-keys', '-t', target, 'Escape'])
        } else if (
          !this.interruptedRecently(sessionId) &&
          (working || (await this.workingByEventLog(pane, options)))
        ) {
          await execTmux(['send-keys', '-t', target, '-H', '03'])
          this.interruptedAt.set(sessionId, Date.now())
        } else if (
          waitUntil !== undefined && performance.now() < waitUntil &&
          !this.interruptedRecently(sessionId)
        ) {
          // A message just submitted: its turn may not show yet.
          await new Promise((resolve) => setTimeout(resolve, SUBMITTED_TURN_POLL_MS))
          if (!(await this.sameOwner(sessionId, owner))) return false
          continue
        }
        return true
      }
    })
  }

  // The footer can still offer the interrupt key for a moment after the
  // first Ctrl+C has ended the turn.
  private interruptedRecently(sessionId: string): boolean {
    const last = this.interruptedAt.get(sessionId)
    return last !== undefined && Date.now() - last < INTERRUPT_REPEAT_MS
  }

  // Copilot can stop offering its interrupt key, or word it differently, in
  // any release. Its event log still says whether a turn is open, so Stop
  // asks it -- but never over a prompt the pane shows idle.
  private async workingByEventLog(
    pane: string,
    options: TerminalCancelOptions,
  ): Promise<boolean> {
    if (
      !options.turnOpen ||
      isTerminalVisiblyIdle(pane) ||
      !(await options.turnOpen().catch(() => false))
    ) {
      return false
    }
    console.warn(
      'Copilot did not offer its interrupt key while its event log had a turn open; interrupting anyway',
    )
    return true
  }

  async send(
    sessionId: string,
    content: string,
    enqueue: boolean,
    options: TerminalSendOptions = {},
  ): Promise<boolean> {
    return this.sendInternal(sessionId, content, enqueue, options.idleOnly === true, options)
  }

  async sendWhenIdle(
    sessionId: string,
    content: string,
    options: Pick<TerminalSendOptions, 'queueDelivery' | 'onSubmitted' | 'confirm'> = {},
  ): Promise<boolean> {
    return this.sendInternal(sessionId, content, false, true, options)
  }

  /** Whether the session's terminal is still owned as `owner` records. */
  private async sameOwner(sessionId: string, owner: TerminalOwner): Promise<boolean> {
    const current = await this.owner(sessionId, owner.target, true)
    return current !== undefined && matchesTerminalOwner(current, owner)
  }

  private async clearComposerForReplacement(
    sessionId: string,
    owner: TerminalOwner,
    pane: string,
    confirm?: () => void,
    backgroundShellsOnly?: TerminalSendOptions['backgroundShellsOnly'],
  ): Promise<string> {
    const readable = composerText(pane)
    if (readable === undefined) {
      throw new TerminalDraftConflictError('composer-unreadable')
    }
    if (!composerHoldsText(pane)) {
      return pane
    }
    if (
      isTerminalOverlay(pane) ||
      parseTerminalPermission(pane) ||
      hasTerminalQuestionFrame(pane) ||
      parseTerminalFormPrompt(pane) ||
      // Beside background shells, the busy row is weighed below, on a pane
      // captured after the event log.
      (isTerminalAgentWorking(pane) && !backgroundShellsOnly)
    ) {
      throw new TerminalDraftConflictError('changed-before-clear')
    }
    const currentOwner = await this.owner(sessionId, owner.target, true)
    if (
      !currentOwner ||
      currentOwner.pid !== owner.pid ||
      currentOwner.rootPid !== owner.rootPid ||
      currentOwner.target !== owner.target
    ) {
      throw new TerminalDraftConflictError('owner-changed-before-clear')
    }
    const { pane: currentPane, besideShells } = await captureForReplacement(
      owner.target,
      backgroundShellsOnly,
    )
    // The event log was read since the owner was checked.
    if (besideShells && !(await this.sameOwner(sessionId, owner))) {
      throw new TerminalDraftConflictError('owner-changed-before-clear')
    }
    if (
      composerText(currentPane) === undefined ||
      !terminalInputReady(currentPane, besideShells) ||
      isTerminalOverlay(currentPane) ||
      parseTerminalPermission(currentPane) ||
      hasTerminalQuestionFrame(currentPane) ||
      parseTerminalFormPrompt(currentPane) ||
      (!besideShells && isTerminalAgentWorking(currentPane))
    ) {
      throw new TerminalDraftConflictError('changed-before-clear')
    }
    if (!composerHoldsText(currentPane)) {
      return currentPane
    }
    const conditions = [
      `#{==:#{pane_id},${tmuxTargetId(owner.target)}}`,
      `#{==:#{pane_pid},${owner.rootPid}}`,
    ]
    confirm?.()
    const cleared = await execTmux([
      'if-shell',
      '-F',
      '-t',
      owner.target,
      conditions.reduce((left, right) => `#{&&:${left},${right}}`),
      `send-keys -t ${tmuxTargetId(owner.target)} C-u ; display-message -p cleared`,
      'display-message -p changed',
    ], { timeout: 2_000 })
    if (cleared.stdout.trim() !== 'cleared') {
      throw new TerminalDraftConflictError('owner-changed-before-clear')
    }
    let previousEmpty: string | undefined
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      const { pane: clearedPane, besideShells: clearedBesideShells } =
        await captureForReplacement(owner.target, backgroundShellsOnly, 2_000)
      const text = composerText(clearedPane)
      if (
        text !== undefined &&
        !composerHoldsText(clearedPane) &&
        terminalInputReady(clearedPane, clearedBesideShells)
      ) {
        if (text === previousEmpty) {
          const finalOwner = await this.owner(sessionId, owner.target, true)
          if (
            finalOwner &&
            finalOwner.pid === owner.pid &&
            finalOwner.rootPid === owner.rootPid &&
            finalOwner.target === owner.target
          ) {
            return clearedPane
          }
          throw new TerminalDraftConflictError('owner-changed-after-clear')
        }
        previousEmpty = text
      } else {
        previousEmpty = undefined
      }
    }
    throw new TerminalDraftConflictError('clear-unconfirmed')
  }

  private async sendInternal(
    sessionId: string,
    content: string,
    enqueue: boolean,
    idleOnly: boolean,
    options: TerminalSendOptions = {},
  ): Promise<boolean> {
    content = typedText(content)
    return this.serialize(sessionId, async () => {
      // Beside background shells, anything in the way before the paste is
      // refused quietly: nothing was typed, so the queued prompt waits.
      const besideShells = options.backgroundShellsOnly !== undefined
      const readyOwner = this.inputReadySessions.get(sessionId)
      const automaticOwner = this.automaticStartupSessions.get(sessionId)
      const expectedTarget = readyOwner?.target ?? automaticOwner?.target
      const owner = await this.owner(
        sessionId,
        expectedTarget,
      )
      if (!owner) {
        this.inputReadySessions.delete(sessionId)
        this.automaticStartupSessions.delete(sessionId)
        if (expectedTarget && (await this.owner(sessionId, undefined, true))) {
          throw Object.assign(
            new Error(
              'The terminal session reopened in a different pane. Check it there before sending another message.',
            ),
            { statusCode: 409 },
          )
        }
        return false
      }
      if (
        readyOwner?.pid === owner.pid &&
        readyOwner.target === owner.target
      ) {
        const pane = await capturePane(owner.target)
        const overlay = isTerminalOverlay(pane)
        if (
          overlay ||
          isTerminalSessionInUseConflict(pane) ||
          parseTerminalPermission(pane) ||
          hasTerminalQuestionFrame(pane) ||
          parseTerminalFormPrompt(pane)
        ) {
          if (isTerminalSessionInUseConflict(pane)) {
            const error = terminalSessionInUseError(pane)
            throw besideShells ? queuedDeliveryRefusal(error) : error
          }
          throw Object.assign(
            new Error('The terminal is waiting for user input. Answer it before sending a message.'),
            {
              statusCode: 409,
              ...((idleOnly && overlay) || besideShells
                ? {
                    uncertainDelivery: false,
                    reasonCode: 'terminal-not-ready.queue',
                  }
                : {}),
            },
          )
        }
      } else {
        // Not seen ready by this process, as after a hub restart. A Copilot
        // that has been running a while has nothing left to open over its
        // prompt, so it is not held to the settling a fresh one needs.
        const settled = await this.ownerSettled(owner.pid)
        // Native-queued commands keep the full wait: Copilot queues them itself.
        const boundedSteer =
          settled &&
          !idleOnly &&
          !enqueue &&
          options.allowDuringAgentExecution === true
        let startup: Awaited<ReturnType<typeof waitForTerminalStartup>>
        try {
          startup = await waitForTerminalStartup(
            owner.target,
            automaticOwner?.pid === owner.pid &&
              automaticOwner.target === owner.target,
            async () => {
              const current = await this.owner(sessionId, owner.target, true)
              if (!current || current.pid !== owner.pid) {
                throw Object.assign(
                  new Error(
                    'The terminal owner changed while it was becoming ready.',
                  ),
                  { statusCode: 409 },
                )
              }
            },
            boundedSteer
              ? SETTLED_STEER_READY_TIMEOUT_MS
              : this.startupTimeoutMs,
            settled ? SETTLED_READY_FRAMES : undefined,
          )
        } catch (error) {
          const notReady =
            error instanceof Error && /did not become ready/i.test(error.message)
          if ((idleOnly || besideShells) && notReady) {
            throw Object.assign(
              new Error(
                'The terminal is not ready for this input. Wait for its composer, or queue the message while the agent is working.',
              ),
              {
                statusCode: 409,
                uncertainDelivery: false,
                reasonCode: 'terminal-not-ready.queue',
              },
            )
          }
          if (boundedSteer && notReady && !options.replaceExistingInput) {
            throw Object.assign(
              new Error(
                'The terminal is not ready for this input. Wait for its composer, or queue the message while the agent is working.',
              ),
              {
                statusCode: 409,
                uncertainDelivery: false,
                reasonCode: 'terminal-not-ready.steer',
              },
            )
          }
          if (
            options.replaceExistingInput &&
            error instanceof Error &&
            /did not become ready/i.test(error.message)
          ) {
            throw new TerminalDraftConflictError('composer-not-ready')
          }
          throw error
        }
        if (startup !== 'ready') {
          const pane = await capturePane(owner.target)
          if (isTerminalSessionInUseConflict(pane)) {
            const error = terminalSessionInUseError(pane)
            throw besideShells ? queuedDeliveryRefusal(error) : error
          }
          const overlay = isTerminalOverlay(pane)
          throw Object.assign(
            new Error('The terminal is waiting for user input. Answer it before sending a message.'),
            {
              statusCode: 409,
              ...((idleOnly && overlay) || besideShells
                ? {
                    uncertainDelivery: false,
                    reasonCode: 'terminal-not-ready.queue',
                  }
                : {}),
            },
          )
        }
      }
      // What the pane already holds is not evidence that this message
      // arrived: the same text may have been sent before, and an earlier
      // large paste leaves a placeholder of its own.
      const confirmation = confirmationLine(content)
      let paneBeforePaste = await capturePane(owner.target)
      // The previous submitted/queued prompt may still be awaiting repaint.
      // Wait briefly without typing, but never overwrite a draft that remains.
      for (
        let attempt = 0;
        attempt < 10 &&
        composerText(paneBeforePaste) !== undefined &&
        composerHoldsText(paneBeforePaste);
        attempt += 1
      ) {
        await new Promise((resolve) => setTimeout(resolve, 50))
        paneBeforePaste = await capturePane(owner.target)
      }
      let currentOwner = await this.owner(sessionId, owner.target, true)
      if (!currentOwner || currentOwner.pid !== owner.pid) {
        this.inputReadySessions.delete(sessionId)
        this.automaticStartupSessions.delete(sessionId)
        throw Object.assign(
          new Error(
            'The terminal owner changed while it was becoming ready. Check the terminal before sending this message again.',
          ),
          { statusCode: 409 },
        )
      }
      paneBeforePaste = await capturePane(currentOwner.target)
      const replacementComposerHasText =
        composerText(paneBeforePaste) !== undefined &&
        composerHoldsText(paneBeforePaste)
      if (
        options.replaceExistingInput &&
        (replacementComposerHasText || !terminalInputReady(paneBeforePaste)) &&
        !isTerminalOverlay(paneBeforePaste) &&
        !isTerminalAgentWorking(paneBeforePaste) &&
        !isTerminalSessionInUseConflict(paneBeforePaste) &&
        !parseTerminalPermission(paneBeforePaste) &&
        !hasTerminalQuestionFrame(paneBeforePaste) &&
        !parseTerminalFormPrompt(paneBeforePaste)
      ) {
        let replacementOwner = currentOwner
        let ready: Awaited<ReturnType<typeof waitForTerminalStartup>>
        try {
          ready = await waitForTerminalStartup(
            currentOwner.target,
            false,
            async () => {
              const latestOwner = await this.owner(
                sessionId,
                replacementOwner.target,
                true,
              )
              if (
                !latestOwner ||
                latestOwner.target !== replacementOwner.target ||
                latestOwner.rootPid !== replacementOwner.rootPid
              ) {
                throw Object.assign(
                  new Error(
                    'The terminal owner changed while replacement waited for its composer.',
                  ),
                  { statusCode: 409 },
                )
              }
              replacementOwner = latestOwner
            },
            isTerminalLoading(paneBeforePaste)
              ? TERMINAL_STARTUP_TIMEOUT_MS
              : this.replacementComposerTimeoutMs,
            REPLACEMENT_READY_FRAMES,
          )
        } catch (error) {
          if (
            error instanceof Error &&
            /did not become ready/i.test(error.message)
          ) {
            throw new TerminalDraftConflictError('composer-not-ready')
          }
          throw error
        }
        if (ready === 'ready') {
          currentOwner = replacementOwner
          paneBeforePaste = await capturePane(currentOwner.target)
        }
      }
      if (isTerminalSessionInUseConflict(paneBeforePaste)) {
        const error = terminalSessionInUseError(paneBeforePaste)
        throw besideShells ? queuedDeliveryRefusal(error) : error
      }
      const existingInput =
        composerText(paneBeforePaste) !== undefined &&
        composerHoldsText(paneBeforePaste)
      if (existingInput && !options.replaceExistingInput) {
        throw besideShells
          ? queuedDeliveryRefusal(new Error(terminalDraftConflictMessages['unsent-text']))
          : new TerminalDraftConflictError('unsent-text')
      }
      if (isTerminalOverlay(paneBeforePaste)) {
        throw Object.assign(
          new Error(
            'The terminal is showing a full-screen view. Close it there, then send this again.',
          ),
          {
            statusCode: 409,
            ...(idleOnly || besideShells
              ? {
                  uncertainDelivery: false,
                  reasonCode: 'terminal-not-ready.queue',
                }
              : {}),
          },
        )
      }
      if (idleOnly && isTerminalAgentWorking(paneBeforePaste)) {
        throw Object.assign(
          new Error('The terminal started working before queued delivery; nothing was sent'),
          {
            statusCode: 409,
            uncertainDelivery: false,
            reasonCode: 'terminal-not-ready.queue',
          },
        )
      }
      const allowWorking =
        !idleOnly &&
        (enqueue || options.allowDuringAgentExecution === true)
      if (!terminalInputReady(paneBeforePaste, allowWorking)) {
        throw Object.assign(
          new Error(
            'The terminal is not ready for this input. Wait for its composer, or queue the message while the agent is working.',
          ),
          {
            statusCode: 409,
            uncertainDelivery: false,
            ...(idleOnly || besideShells
              ? { reasonCode: 'terminal-not-ready.queue' }
              : allowWorking && !enqueue && !options.replaceExistingInput
                ? { reasonCode: 'terminal-not-ready.steer' }
                : {}),
          },
        )
      }
      this.inputReadySessions.set(sessionId, {
        pid: currentOwner.pid,
        target: currentOwner.target,
        rootPid: currentOwner.rootPid,
      })
      this.automaticStartupSessions.delete(sessionId)
      assertTerminalMessageFits(content)
      return await withTmuxBuffers(tmuxTargetSocket(currentOwner.target), async (buffers) => {
        const buffer = await buffers.load('agentic-remote', content)
        if (existingInput) {
          paneBeforePaste = await this.clearComposerForReplacement(
            sessionId,
            currentOwner,
            paneBeforePaste,
            options.confirm,
            options.backgroundShellsOnly,
          )
        }
        if (options.replaceExistingInput) {
          // With nothing cleared, the send keeps the working tolerance the
          // first readiness check granted; a cleared composer must be idle.
          // Beside background shells, only their wait is borne, on a pane
          // captured after the event log said it is all that is left.
          const ownerBeforePaste = await this.owner(
            sessionId,
            currentOwner.target,
            true,
          )
          const reading = await captureForReplacement(
            currentOwner.target,
            options.backgroundShellsOnly,
          )
          paneBeforePaste = reading.pane
          // The event log was read since the owner was checked.
          const ownerKept = !reading.besideShells ||
            (await this.sameOwner(sessionId, currentOwner))
          const toleratesWorking = options.backgroundShellsOnly
            ? reading.besideShells
            : allowWorking && !existingInput
          if (
            !ownerBeforePaste ||
            ownerBeforePaste.pid !== currentOwner.pid ||
            ownerBeforePaste.rootPid !== currentOwner.rootPid ||
            ownerBeforePaste.target !== currentOwner.target ||
            !ownerKept ||
            composerText(paneBeforePaste) === undefined ||
            !terminalInputReady(paneBeforePaste, toleratesWorking) ||
            composerHoldsText(paneBeforePaste) ||
            isTerminalOverlay(paneBeforePaste) ||
            parseTerminalPermission(paneBeforePaste) ||
            hasTerminalQuestionFrame(paneBeforePaste) ||
            parseTerminalFormPrompt(paneBeforePaste) ||
            (!toleratesWorking && isTerminalAgentWorking(paneBeforePaste))
          ) {
            throw new TerminalDraftConflictError('new-text')
          }
        } else if (options.backgroundShellsOnly) {
          // Checked last, right before the paste, on a pane captured once the
          // event log has been read: nothing opened over the prompt while the
          // log was read goes unseen.
          const pane = await backgroundShellsAllow(
            () => capturePane(currentOwner.target),
            options.backgroundShellsOnly,
          )
          if (!pane || composerHoldsText(pane)) {
            throw queuedDeliveryRefusal(
              new Error('The terminal prompt is no longer free for queued delivery; nothing was sent'),
            )
          }
          // The event log was read since the owner was checked.
          if (!(await this.sameOwner(sessionId, currentOwner))) {
            throw queuedDeliveryRefusal(
              new Error('The terminal owner changed before queued delivery; nothing was sent'),
            )
          }
          paneBeforePaste = pane
        }
        // Outside the delivery try below: a refusal here typed nothing.
        options.confirm?.()
        // The paste can reach the pane even if its acknowledgement is lost.
        // Preflight and buffer preparation above have not changed native input.
        let pasteAcknowledged = false
        try {
          await execTmux([
            'paste-buffer',
            '-p',
            '-d',
            '-b',
            buffer,
            '-t',
            owner.target,
          ])
          pasteAcknowledged = true
          buffers.pasted(buffer)
          return await this.finishSend(
            sessionId,
            currentOwner,
            content,
            confirmation,
            paneBeforePaste,
            enqueue,
            idleOnly,
            options.backgroundShellsOnly,
            options.queueDelivery,
            options.onSubmitted,
          )
        } catch (error) {
          if (!pasteAcknowledged && error && typeof error === 'object' &&
              'syscall' in error && typeof error.syscall === 'string' &&
              /^spawn(?: |$)/.test(error.syscall)) {
            throw error
          }
          if (
            error &&
            typeof error === 'object' &&
            'uncertainDelivery' in error
          ) {
            throw error
          }
          throw Object.assign(
            new Error(
              'The terminal may not have received the message, and the text may still be in the prompt. Check the terminal before sending it again.',
            ),
            { statusCode: 409, uncertainDelivery: true, cause: error },
          )
        }
      })
    })
  }

  private async finishSend(
    sessionId: string,
    owner: TerminalOwner,
    content: string,
    confirmation: string,
    paneBeforePaste: string,
    enqueue: boolean,
    idleOnly: boolean,
    backgroundShellsOnly: TerminalSendOptions['backgroundShellsOnly'],
    queueDelivery: TerminalSendOptions['queueDelivery'],
    onSubmitted?: TerminalSendOptions['onSubmitted'],
  ): Promise<boolean> {
      const target = owner.target
      const paste = await waitForComposerPaste(
        target,
        paneBeforePaste,
        confirmation,
        content,
        this.pasteConfirmationTimeoutMs,
        Boolean(onSubmitted),
      )
      // Only how long it took and whether the prompt could be read, never
      // what it holds.
      const readable = `composer readable: ${paste.composerReadable ? 'yes' : 'no'}`
      if (!paste.confirmed) {
        console.warn(
          `Copilot did not show a paste in session ${sessionId} within ${paste.elapsedMs} ms (${readable}); Enter was not pressed`,
        )
        // The prompt never showed the message, so pressing Enter would send
        // whatever it does hold and still be reported as delivered.
        //
        // The deadline passed. Never clear the composer or repeat the paste:
        // Reading the composer and then clearing it cannot be made one act:
        // whatever is read, a person at the terminal can type between the
        // reading and the keystroke, and Ctrl+U takes the whole composer.
        // Putting their text back is not possible either -- the pane shows a
        // wrapped, marker-prefixed rendering, and a large paste as a
        // placeholder, so what could be typed back is a different message.
        //
        // tmux accepted the paste whether or not it was ever seen to arrive,
        // and a loaded CLI can draw it after this has stopped looking, so the
        // text may well be sitting in the prompt. That is said plainly instead:
        // a message left behind is recoverable by the person looking at it,
        // and their own unsent writing destroyed by us is not.
        throw Object.assign(
          new Error(
            'The terminal did not receive the message, and the text may still be in the prompt. Check the terminal before sending it again.',
          ),
          // Said outright rather than left to be read back out of the wording.
          // Every failure after the buffer was accepted is uncertain in the
          // same way, and matching on the message recognised only this one.
          { statusCode: 409, uncertainDelivery: true },
        )
      }
      if (paste.elapsedMs > SLOW_PASTE_CONFIRMATION_MS) {
        console.warn(
          `Copilot took ${paste.elapsedMs} ms to show a paste in session ${sessionId} (${readable})`,
        )
      }
      // The paste may have been awaited for many seconds, and the event
      // log read since: the key goes only to the owner the paste was typed in.
      const sameOwner = () => this.sameOwner(sessionId, owner)
      if (queueDelivery) {
        // Flow control goes off first, so the last reading is the one right
        // before the key: the log, then the pane, then the owner. It does no
        // harm if that reading picks Enter.
        const pressed = await withoutFlowControl(target, async () => {
          // One blank repaint must not leave the message in the prompt: a
          // refusal is read again, the log and the pane, a few times first.
          for (let reading = 0; ; reading += 1) {
            const log = await queueDelivery.shellEvidence()
            let key = queuedSubmitKey(await capturePane(target), log, content, paste.composer)
            // The pane can't tell the shells' wait from a turn begun after the
            // log was read: Copilot 1.0.122 at 80 to 100 columns, with a mode
            // hint and text in the prompt, cuts that wait's row to its bare
            // key, as it does a turn's. Requiring the row to name the wait
            // left the message behind the shells. So Enter reads the log and
            // then the pane again, and that second reading decides: the pane
            // is always the last thing read before a key, so Enter never
            // answers a dialog opened meanwhile, and a turn begun after the
            // second log read is only steered.
            if (key === 'Enter') {
              const again = await queueDelivery.shellEvidence()
              key = queuedSubmitKey(await capturePane(target), again, content, paste.composer)
            }
            if (key) {
              await pressSubmitKey(target, key, sameOwner)
              this.submittedAt.set(sessionId, performance.now())
              return key
            }
            if (reading >= LAST_READING_RETRIES) throw new Error('The terminal changed before queued submission')
            await new Promise((resolve) => setTimeout(resolve, LAST_READING_RETRY_MS))
          }
        })
        onSubmitted?.(paste.working, pressed)
        return true
      }
      if (backgroundShellsOnly) {
        // Enter goes to whatever has the keyboard, so only a live prompt
        // with nothing open over it, captured once the event log has been
        // read, is pressed.
        if (!(await backgroundShellsAllow(() => capturePane(target), backgroundShellsOnly))) {
          throw new Error('The terminal changed before queued submission')
        }
      } else if (idleOnly) {
        const current = await capturePane(target)
        if (isTerminalOverlay(current) || isTerminalAgentWorking(current)) {
          throw new Error('The terminal changed before queued submission')
        }
      }
      if (enqueue) await withoutFlowControl(target, () => pressSubmitKey(target, 'queue', sameOwner))
      else await pressSubmitKey(target, 'Enter', sameOwner)
      this.submittedAt.set(sessionId, performance.now())
      onSubmitted?.(paste.working, enqueue ? 'queue' : 'Enter')
      return true
  }

  private async ownerSettled(pid: number): Promise<boolean> {
    try {
      return Date.now() - (await processStartTimeMs(pid)) >= this.settledOwnerAgeMs
    } catch {
      return false
    }
  }

  private async target(
    sessionId: string,
    fresh = false,
  ): Promise<string | undefined> {
    return (await this.owner(sessionId, undefined, fresh))?.target
  }

  private async owner(
    sessionId: string,
    expectedTarget?: string,
    fresh = false,
  ): Promise<TerminalOwner | undefined> {
    const active = await this.activeProcesses(fresh, expectedTarget)
    const candidates = active.filter(
      (candidate) => candidate.sessionId === sessionId,
    )
    for (const processInfo of candidates) {
      const pane = await tmuxTargetForPid(processInfo.pid, expectedTarget)
      if (pane && (!expectedTarget || pane.target === expectedTarget)) {
        await this.processPaneRoots.observe(sessionId, pane, processInfo.pid, processInfo.startTime)
        return {
          pid: processInfo.pid,
          target: pane.target,
          rootPid: pane.rootPid,
        }
      }
    }
    if (active.socketFailure) throw active.socketFailure.cause
    return undefined
  }

  private async formOwner(
    sessionId: string,
    expected: TerminalOwner,
  ): Promise<TerminalOwner | undefined> {
    if (!(await isDirectCopilotSessionProcess(expected.pid, sessionId))) {
      return this.owner(sessionId, expected.target, true)
    }
    const { stdout } = await execTmux([
      'display-message', '-p', '-t', expected.target,
      '#{pane_id}\t#{pane_pid}',
    ], { timeout: 2_000 })
    return stdout.trim() === `${tmuxTargetId(expected.target)}\t${expected.rootPid}` &&
      (await processAncestors(expected.pid)).has(expected.rootPid)
      ? expected
      : undefined
  }

  private async boundOwner(
    sessionId: string,
    fresh = false,
  ): Promise<TerminalOwner | undefined> {
    const ready = this.inputReadySessions.get(sessionId)
    const automatic = this.automaticStartupSessions.get(sessionId)
    const expectedTarget = ready?.target ?? automatic?.target
    const owner = await this.owner(
      sessionId,
      expectedTarget,
      fresh,
    )
    if (owner || !expectedTarget) {
      return owner
    }
    if (await this.owner(sessionId, undefined, true)) {
      // The session moved to a pane this controller did not authorize. Refuse
      // the operation that observed the move, but release the dead binding so
      // a later operation can deliberately rediscover the replacement.
      this.inputReadySessions.delete(sessionId)
      this.automaticStartupSessions.delete(sessionId)
    }
    return undefined
  }

  private async boundTarget(
    sessionId: string,
    fresh = false,
  ): Promise<string | undefined> {
    return (await this.boundOwner(sessionId, fresh))?.target
  }

  private activeProcesses(
    fresh = false,
    expectedTarget?: string,
  ): ReturnType<typeof findActiveCopilotProcesses> {
    const now = Date.now()
    // A bound pane (including one just launched) needs only its own server.
    // Keep that result separate from the cross-socket discovery cache.
    const scope = expectedTarget === undefined ? undefined : tmuxTargetSocket(expectedTarget) ?? null
    const cached = this.activeProcessCache.get(scope)
    if (!fresh && cached && cached.expiresAt > now) return cached.processes
    const processes = scope === undefined
      ? findActiveCopilotProcesses(true)
      : findActiveCopilotProcesses(false, [scope ?? undefined])
    this.activeProcessCache.set(scope, { expiresAt: now + 500, processes })
    return processes
  }

  private async waitForNewOwner(
    sessionId: string,
    previousPid: number,
    expectedTarget: string,
  ): Promise<TerminalOwner> {
    for (let attempt = 0; attempt < 150; attempt += 1) {
      const owner = await this.owner(sessionId, expectedTarget)
      // The wait in front of a relaunch carries the command it becomes, as
      // does the scope it starts that command in, so discovery can find either
      // first. It is the owner once it has become that command.
      if (
        owner &&
        owner.pid !== previousPid &&
        !(await awaitingRelaunch(owner.pid))
      ) {
        return owner
      }
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    throw new Error('Copilot did not restart in the tmux pane')
  }

  /** Replaces what `target` runs with `command` once `replaced` have exited. */
  private async relaunch(
    target: string,
    cwd: string,
    command: string[],
    replaced: number[],
  ): Promise<void> {
    await execTmux([
      'respawn-pane',
      '-k',
      '-t',
      target,
      '-c',
      cwd,
      ...afterExit(
        replaced,
        detachedTmuxCommand(await sessionLaunchCommand(command, this.sessionScope)),
      ),
    ])
  }

  /** The owner and whatever a failed relaunch left running in its pane. */
  private async rollbackReplaced(owner: TerminalOwner): Promise<number[]> {
    try {
      const { stdout } = await execTmux([
        'display-message',
        '-p',
        '-t',
        owner.target,
        '#{pane_pid}',
      ])
      const root = Number.parseInt(stdout.trim(), 10)
      return Number.isInteger(root) && root > 0 ? [owner.pid, root] : [owner.pid]
    } catch {
      return [owner.pid]
    }
  }

  private async createWindow(
    sessionId: string,
    cwd: string,
    title: string,
    allowAllPermissions: boolean,
    runtime?: SessionRuntimeInfo,
    resumeExisting = false,
    options?: TerminalLaunchOptions,
  ): Promise<{ sessionName: string; windowId: string }> {
    const socket = options ? options.socket : await launchTmuxSocket()
    const sessions = (await listTmuxSessions(socket)).filter(({ name }) => !name.startsWith(PROBE_SESSION_PREFIX))
    const managed = isTmuxSocketLabel(socket)
    const configured = process.env.AGENTIC_REMOTE_TMUX_SESSION?.trim() || (managed ? 'agentic-remote' : '')
    const selected = configured
      ? sessions.find((session) => session.name === configured)
      : sessions.toSorted(
          (left, right) =>
            right.attached - left.attached || left.createdAt - right.createdAt,
        )[0]
    if (configured && !selected && !managed) {
      throw new Error(`Configured tmux session not found: ${configured}`)
    }
    const copilot = process.env.COPILOT_BIN?.trim() || '/usr/local/bin/copilot'
    const windowName = safeWindowName(title)
    const format = '#{session_name}\t#{window_id}'
    const command = await sessionLaunchCommand([
      copilot,
      ...(allowAllPermissions ? ['--yolo'] : []),
      resumeExisting ? '--resume' : '--session-id',
      sessionId,
      ...(runtime?.model ? ['--model', runtime.model] : []),
      ...(runtime?.reasoningEffort
        ? ['--effort', runtime.reasoningEffort]
        : []),
      ...(runtime?.contextTier ? ['--context', runtime.contextTier] : []),
      ...(runtime?.mode ? ['--mode', runtime.mode] : []),
    ], this.sessionScope)
    // Copilot draws its composer with half-block glyphs when the terminal
    // advertises truecolor, and with plain rules when it does not. The frame
    // is what says the composer is live, so a window that inherits no
    // COLORTERM never looks ready and the session times out being created.
    // The window is given the same terminal either way rather than left to
    // whatever started the service.
    const environment = ['-e', 'COLORTERM=truecolor']
    const args = selected
      ? [
          'new-window',
          '-d',
          '-P',
          '-F',
          format,
          '-t',
          `=${selected.name}:`,
          '-n',
          windowName,
          '-c',
          cwd,
          ...environment,
          ...detachedTmuxCommand(command),
        ]
      : [
          'new-session',
          '-d',
          '-P',
          '-F',
          format,
          '-s',
          configured || 'agentic-remote',
          '-n',
          windowName,
          '-c',
          cwd,
          ...environment,
          ...detachedTmuxCommand(command),
        ]
    options?.onLaunchAttempt?.()
    const output = (await execTmux(args, { socket })).stdout.trim()
    const [sessionName, window] = output.split('\t', 2)
    if (!sessionName || !/^@\d+$/u.test(window ?? '')) {
      throw new Error('tmux did not return the created window')
    }
    const windowId = tmuxTarget(window, socket)
    await execTmux([
      'set-option',
      '-w',
      '-t',
      windowId,
      'automatic-rename',
      'off',
    ])
    const pane = (
      await execTmux([
        'display-message',
        '-p',
        '-t',
        windowId,
        '#{pane_id}',
      ])
    ).stdout.trim()
    if (!/^%\d+$/u.test(pane)) {
      await execTmux(['kill-window', '-t', windowId]).catch(
        () => undefined,
      )
      throw new Error('tmux did not return the created pane')
    }
    const expectedTarget = tmuxTarget(pane, socket)
    try {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const owner = await this.owner(sessionId, expectedTarget)
        if (owner) {
          let validatedOwner = owner
          const startup = await waitForTerminalStartup(
            owner.target,
            true,
            async () => {
              const current = await this.owner(
                sessionId,
                validatedOwner.target,
                true,
              )
              if (
                !current ||
                current.target !== validatedOwner.target ||
                current.rootPid !== validatedOwner.rootPid
              ) {
                throw new Error(
                  'The terminal owner changed during startup',
                )
              }
              // The CLI may replace its process while preserving the same
              // tmux pane and session identity during startup.
              validatedOwner = current
            },
          )
          if (startup === 'ready') {
            this.inputReadySessions.set(sessionId, {
              pid: validatedOwner.pid,
              target: validatedOwner.target,
              rootPid: validatedOwner.rootPid,
            })
            this.automaticStartupSessions.delete(sessionId)
          } else {
            this.automaticStartupSessions.set(sessionId, {
              pid: validatedOwner.pid,
              target: validatedOwner.target,
              rootPid: validatedOwner.rootPid,
            })
          }
          return { sessionName, windowId: window }
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      throw new Error('Copilot did not start in the new tmux window')
    } catch (error) {
      this.inputReadySessions.delete(sessionId)
      this.automaticStartupSessions.delete(sessionId)
      await execTmux(['kill-window', '-t', windowId]).catch(
        () => undefined,
      )
      throw error
    }
  }

  sending(sessionId: string): boolean {
    return this.operations.has(sessionId)
  }

  private async serialize<T>(
    sessionId: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous = this.operations.get(sessionId) || Promise.resolve()
    const current = previous.catch(() => undefined).then(operation)
    this.operations.set(sessionId, current)
    try {
      return await current
    } finally {
      if (this.operations.get(sessionId) === current) {
        this.operations.delete(sessionId)
      }
    }
  }
}

interface TmuxSessionInfo {
  name: string
  attached: number
  createdAt: number
}

export function isTerminalSessionInUsePrompt(pane: string): boolean {
  return Boolean(parseTerminalSessionInUse(pane))
}

export function isTerminalSessionInUseConflict(pane: string): boolean {
  return Boolean(
    parseTerminalSessionInUse(pane) ||
      hasPassiveTerminalSessionInUseWarning(pane),
  )
}

export function isTerminalDesktopInstallPrompt(pane: string): boolean {
  const lines = pane.split('\n')
  const cleaned = lines.map(cleanDialogLine)
  const prompt = cleaned.findLastIndex((line) =>
    /^Install it now\?$/i.test(line),
  )
  const frame = activeBottomFrame(lines, prompt)
  if (!frame) {
    return false
  }
  const activeLines = cleaned.slice(frame.start, frame.end + 1)
  const activeView = activeLines.join(' ').replace(/\s+/gu, ' ')
  return (
    activeLines.some((line) => /^THE GITHUB COPILOT APP$/i.test(line)) &&
    /Now generally available!/i.test(activeView) &&
    // The panel always draws a marker against whichever choice is selected.
    // Text that merely says the same words -- pasted into the composer, or
    // recalled into it -- carries no selection, and answering that would send
    // Enter or `n` into somebody's draft. Without the marker this is not a
    // panel being shown, whatever else the frame says.
    activeLines.some((line) =>
      /(?:^|\s)[>❯]\s*(?:Yes,\s*install|No,\s*thanks)/i.test(line),
    ) &&
    /Yes,\s*install/i.test(activeView) &&
    /No,\s*thanks/i.test(activeView) &&
    /←\/→\s+(?:to\s+)?choose/i.test(activeView) &&
    /Enter\s+(?:to\s+)?select/i.test(activeView) &&
    /Y\s*\/\s*N/i.test(activeView)
  )
}

function desktopInstallPromptIdentity(pane: string): string | undefined {
  if (!isTerminalDesktopInstallPrompt(pane)) return undefined
  const lines = pane.split('\n')
  const cleaned = lines.map(cleanDialogLine)
  const prompt = cleaned.findLastIndex((line) => /^Install it now\?$/i.test(line))
  const frame = activeBottomFrame(lines, prompt)
  return frame ? cleaned.slice(frame.start, frame.end + 1).join('\n') : undefined
}

function hasComposerAfter(lines: string[], index: number): boolean {
  return terminalComposerFrame(lines.slice(index + 1), false) !== undefined
}

function activeBottomFrame(
  lines: string[],
  marker: number,
): { start: number; end: number } | undefined {
  if (marker < 0) {
    return undefined
  }
  const frames: number[] = []
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s*╭[\u2500-\u257f]*╮?\s*$/u.test(lines[index])) {
      frames.push(index)
      continue
    }
    if (!/^\s*╰[\u2500-\u257f]*╯?\s*$/u.test(lines[index])) {
      continue
    }
    const start = frames.pop()
    if (
      start !== undefined &&
      start < marker &&
      marker < index &&
      lines.slice(index + 1).every((line) => !line.trim())
    ) {
      const rawContent = lines.slice(start + 1, index)
      if (rawContent.some((line) => /^\s*┃/u.test(line))) {
        continue
      }
      if (
        containsCopiedInteractiveFrame(
          rawContent.map(stripOuterFrameEdge),
        )
      ) {
        continue
      }
      const content = rawContent.map(cleanDialogLine)
      const firstContent = content.find(Boolean)
      if (firstContent && /^[>❯](?:\s|$)/u.test(firstContent)) {
        continue
      }
      return { start, end: index }
    }
  }
  return undefined
}

function stripOuterFrameEdge(line: string): string {
  return line
    .trim()
    .replace(/^│\s?/u, '')
    .replace(/\s?│$/u, '')
    .trim()
}

function containsCopiedInteractiveFrame(lines: string[]): boolean {
  const frames: number[] = []
  for (let index = 0; index < lines.length; index += 1) {
    if (/^╭[\u2500-\u257f]*╮?$/u.test(lines[index])) {
      frames.push(index)
      continue
    }
    if (!/^╰[\u2500-\u257f]*╯?$/u.test(lines[index])) {
      continue
    }
    const start = frames.pop()
    if (start === undefined) {
      continue
    }
    const copiedLines = lines.slice(start + 1, index)
    const copied = copiedLines.join('\n')
    const content = copiedLines.map(cleanDialogLine)
    const normalized = content.join(' ').replace(/\s+/gu, ' ')
    const hasSelect = /enter\s+(?:to\s+)?select/i.test(normalized)
    const copiedDesktop =
      /Install it now\?/i.test(normalized) && /Y\s*\/\s*N/i.test(normalized)
    const copiedCancelable =
      (/(Session in use|Do you trust the files in this folder\?)/i.test(normalized) ||
        content.some((line) => FOLDER_TRUST_HEADING.test(line))) &&
      /esc\s+(?:to\s+)?cancel/i.test(normalized)
    const copiedCommand =
      /(?:Do you want to |Allow Copilot to |Run extension tool ")/u.test(normalized) &&
      /esc\s+(?:to\s+)?cancel/i.test(normalized)
    const copiedQuestion =
      /\bQuestion\b/i.test(copied) &&
      /enter\s+(?:to\s+)?(?:confirm|submit)/i.test(normalized) &&
      /esc\s+(?:to\s+)?cancel/i.test(normalized)
    if (
      (hasSelect && (copiedDesktop || copiedCancelable || copiedCommand)) ||
      copiedQuestion
    ) {
      return true
    }
  }
  return false
}

const TERMINAL_NOT_READY_MESSAGE = 'Copilot did not become ready for terminal input'

/**
 * Runs a startup capture bounded by the startup deadline. Its timeout is the
 * time left, so on a loaded host the last capture can be cut off just as the
 * deadline passes; that is the deadline expiring, not tmux failing, and must
 * surface as "did not become ready" so callers classify it as such.
 */
async function captureBeforeDeadline<T>(
  deadline: number,
  capture: (timeout: number) => Promise<T>,
): Promise<T> {
  try {
    return await capture(Math.max(1, deadline - Date.now()))
  } catch (error) {
    if (
      error instanceof Error &&
      (error as { killed?: unknown }).killed === true &&
      (error as { code?: unknown }).code !== 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER'
    ) {
      throw new Error(TERMINAL_NOT_READY_MESSAGE)
    }
    throw error
  }
}

async function clearAutomaticStartupPrompts(
  target: string,
  validateOwner: () => Promise<void>,
  deadline: number,
): Promise<void> {
  const capture = () =>
    captureBeforeDeadline(deadline, async (timeout) =>
      (
        await execTmux(['capture-pane', '-J', '-p', '-t', target], {
          timeout,
        })
      ).stdout,
    )

  const waitUntilClosed = async (
    isOpen: (pane: string) => boolean,
  ): Promise<void> => {
    for (let attempt = 0; attempt < 100 && Date.now() < deadline; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100))
      if (!isOpen(await capture())) {
        return
      }
    }
    throw new Error('Copilot startup prompt did not close')
  }

  // More than one known prompt can appear in sequence. Handle each once, then
  // re-read the screen to decide whether another distinct prompt followed it.
  for (let prompt = 0; prompt < 10 && Date.now() < deadline; prompt += 1) {
    const pane = await capture()
    if (
      hasTerminalCommandPermissionQuestion(pane) ||
      isTerminalSessionInUseConflict(pane) ||
      parseTerminalPermission(pane) ||
      hasTerminalQuestionFrame(pane) ||
      parseTerminalFormPrompt(pane)
    ) {
      return
    }
    if (isTerminalDesktopInstallPrompt(pane)) {
      // Agentic Remote already supplies the remote supervision UI. Opening a
      // browser to install a separate desktop app cannot help this headless
      // terminal and keeps the first real prompt from reaching the composer.
      const identity = desktopInstallPromptIdentity(pane)
      await validateOwner()
      const current = await capture()
      if (
        identity === undefined ||
        hasTerminalCommandPermissionQuestion(current) ||
        parseTerminalPermission(current) ||
        hasTerminalQuestionFrame(current) ||
        parseTerminalFormPrompt(current) ||
        desktopInstallPromptIdentity(current) !== identity
      ) {
        return
      }
      await execTmux(['send-keys', '-t', target, 'n'])
      await waitUntilClosed(isTerminalDesktopInstallPrompt)
    } else {
      return
    }
  }
  throw new Error('Too many Copilot startup prompts appeared in sequence')
}

export async function waitForTerminalStartup(
  target: string,
  handleAutomaticPrompts = true,
  validateOwner: () => Promise<void> = async () => undefined,
  timeoutMs = TERMINAL_STARTUP_TIMEOUT_MS,
  requiredReadyFrames = 30,
): Promise<'ready' | 'action-required'> {
  const deadline = Date.now() + timeoutMs
  let readyFrames = 0
  while (Date.now() < deadline) {
    const pane = await captureBeforeDeadline(deadline, (timeout) =>
      capturePane(target, timeout),
    )
    if (
      hasTerminalCommandPermissionQuestion(pane) ||
      isTerminalSessionInUseConflict(pane) ||
      parseTerminalPermission(pane) ||
      hasTerminalQuestionFrame(pane) ||
      parseTerminalFormPrompt(pane)
    ) {
      return 'action-required'
    }
    if (isTerminalDesktopInstallPrompt(pane)) {
      if (!handleAutomaticPrompts) {
        return 'action-required'
      }
      await clearAutomaticStartupPrompts(target, validateOwner, deadline)
      readyFrames = 0
      continue
    }
    if (isTerminalOverlay(pane)) {
      return 'action-required'
    }
    if (hasLiveTerminalComposer(pane)) {
      // Copilot briefly paints an empty composer before opening delayed
      // startup prompts such as the desktop-app promotion. Returning on that
      // first frame lets the first message be pasted into the prompt that
      // replaces it. Require the composer to remain available long enough for
      // those startup prompts to appear and be handled.
      readyFrames += 1
      if (readyFrames >= requiredReadyFrames) {
        await validateOwner()
        return 'ready'
      }
    } else {
      readyFrames = 0
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(TERMINAL_NOT_READY_MESSAGE)
}

function cleanDialogLine(line: string): string {
  return line
    .replace(/^[\s│┃╭╰]+/u, '')
    .replace(/[\s│┃╮╯]+$/u, '')
    .trim()
}

/**
 * The version the CLI is advertising as an update, or undefined when it is not
 * offering one. The notice lives in the status bar the CLI repaints below its
 * composer, so only that region is examined; the transcript above it can quote
 * a notice without one being offered.
 */
const COMPOSER_EDGE = /^\s*[╻╹╭╰][\u2580-\u259f\u2500-\u257f]*\s*$/u

export function parseTerminalUpdateNotice(pane: string): string | undefined {
  const lines = pane.split('\n')
  // A pane can be padded with blank lines below the status bar, which would
  // otherwise push the notice out of the region examined below.
  while (lines.length > 0 && !lines[lines.length - 1].trim()) {
    lines.pop()
  }
  // Anchor below the composer's lower edge rather than its top, so text typed
  // into the composer is not read as an offer either.
  const composer = terminalComposerFrame(lines, false)
  // Without a composer the pane is showing a full-screen view, which covers
  // the status bar. The next poll sees it again once the view closes.
  if (!composer) {
    return undefined
  }
  for (const line of lines.slice(composer.bottom + 1)) {
    const match = /\bv?(\d+\.\d+\.\d+[\w.-]*)\s+available\b/i.exec(line)
    if (match && /\/update\b/.test(line)) {
      return match[1]
    }
  }
  return undefined
}

// The CLI redraws a composer frame and a status footer on every frame, so a
// naive pane diff is mostly chrome. Everything below recognises that chrome so
// only genuine command output is reported.
const TERMINAL_CHROME = [
  /^[╻┃╹╭╰│]*[▄▀─━]*[╸╺╹╻┃]*$/u,
  /^[←↑↓→]/u,
  /commands\s+·\s+/u,
  /^\s*$/u,
  // The startup banner and tip render after the pane is first captured, so
  // without this the first command in a session reports them as its output.
  /^[\u2500-\u259f\s]*Copilot v[\d.]+ uses AI\.$/u,
  /^[\u2500-\u259f\s]*Check for mistakes\.$/u,
  /^[●•]?\s*Tip:\s/u,
]

function isTerminalChrome(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) {
    return true
  }
  if (/^[\u2500-\u257f\u2580-\u259f\s]+$/u.test(trimmed)) {
    return true
  }
  return TERMINAL_CHROME.some((pattern) => pattern.test(trimmed))
}

// The composer always sits below the transcript, and the status footer below
// that. Copilot uses either a bordered box or two horizontal separators around
// the prompt, depending on its version.
const COMPOSER_TOP = /^\s*[╻╭][\u2580-\u259f\u2500-\u257f]*\s*$/u
// Both edges of a flat composer are full rules at column 0; its text is indented.
const FLAT_COMPOSER_EDGE = /^[─━]{8,}\s*$/u
const FLAT_COMPOSER_STATUS = /\bSession:\s+\d+(?:\.\d+)?\s+AIC used\s*$/u

interface TerminalComposerFrame {
  top: number
  bottom: number
  flat: boolean
  // Set only on a frame found by where the cursor was rather than by its
  // glyphs: the character drawn in front of the prompt, or '' for none.
  marker?: string
  // The marker a frame found by its glyphs opens with, '' for none: always
  // one for a flat frame, never one for a heavy box.
  promptMarker?: string
}

// For the frames found by the cursor. Line and block characters only ever
// draw a frame: a row of them is a rule, one opening every row is a side, and
// a prompt marker is any other single character that is not a letter or digit.
// Read as a marker, a side would make any box with the cursor in it a prompt.
const COMPOSER_RULE = /^\s*[\u2500-\u259f]{8,}\s*$/u
const COMPOSER_SIDE_BAR = /^[\u2500-\u259f]/u
const COMPOSER_MARKER = /^([^\p{L}\p{N}\s\u2500-\u259f])(?:\s|$)/u
const PROMPT_MARKER = /^([>\u276f])(?:\s|$)/u

function isTerminalContextFooter(line: string): boolean {
  const parts = line.trim().split('·').map((part) => part.trim())
  return (
    parts.length >= 2 &&
    parts.every(Boolean) &&
    /^\d+(?:,\d{3})*(?:\.\d+)?[kKmMgG]?\s+context(?:\s*\(\d+(?:\.\d+)?%\))?$/u
      .test(parts.at(-1) ?? '')
  )
}

function isTerminalModelFooter(line: string, previousLine = ''): boolean {
  const trimmed = line.trim()
  const model = trimmed.replace(/^ctrl\+t\s+show reasoning\s+·\s+/iu, '')
  return (
    trimmed.length > 0 &&
    trimmed.length <= 160 &&
    /(?:open sidebar|\/\s*commands|tab next tab)/iu.test(previousLine) &&
    /^(?:Auto$|Claude\b|Copilot\b|Gemini\b|GPT(?:\b|-)|Grok\b|MAI\b|o\d\b|Raptor\b)/iu
      .test(model)
  )
}

// The hint cells in the order Copilot draws them; each slot appears at most
// once, and only the mode and permission slots have alternatives.
const FOOTER_HINT_SLOTS = [
  ['← open sidebar'],
  ['Interactive', 'Plan', 'Autopilot'],
  ['Allow All', 'Manual Approval'],
  ['/ commands'],
  ['? help'],
  ['tab next tab'],
]
const FOOTER_HINTS = new Set(FOOTER_HINT_SLOTS.flat())
const FOOTER_REASONING = 'ctrl+t show reasoning'

// A row that names any hint cell, or carries the reasoning hint after other
// text, is a hint row and is held to the hint grammar.
function isTerminalHintRow(line: string): boolean {
  return /\S\s+ctrl\+t\b/u.test(line) ||
    line.split('·').some((cell) => FOOTER_HINTS.has(cell.trim().replace(/\s+/gu, ' ')))
}
const FOOTER_MODEL = /^(?:Auto$|Claude\b|Copilot\b|Gemini\b|GPT(?:\b|-)|Grok\b|MAI\b|o\d\b|Raptor\b)/iu
const FOOTER_MODEL_FAMILIES = ['Auto', 'Claude', 'Copilot', 'Gemini', 'GPT', 'Grok', 'MAI', 'o', 'Raptor']
const FOOTER_EFFORTS = ['Low', 'Medium', 'High', 'Extra High', 'Max']
const FOOTER_CONTEXT =
  /^(?:\d+(?:\.\d+)?[KMG]? context(?: \(\d+(?:\.\d+)?%\))?|\(\d+(?:\.\d+)?%\))$/u
const FOOTER_CONTEXT_CUT =
  /^(?:\(\d*(?:\.\d*)?%?|\d+(?:\.\d+)?[KMG]?(?: (?:c(?:o(?:n(?:t(?:e(?:xt?)?)?)?)?)?|context \(\d*(?:\.\d*)?%?))?)$/u

/**
 * Copilot 1.0.98's model hint: the model, then its reasoning effort and the
 * context in use, in that order, each at most once, either later one left out,
 * and only the last cell cut short when the row is narrow. Copilot 1.0.106
 * ends a hint it cut with an ellipsis.
 */
function isFooterModelHint(text: string): boolean {
  let hint = text.trim().replace(/\s+/gu, ' ')
  if (hint.endsWith('…')) hint = hint.slice(0, -1).trimEnd().replace(/\s*·$/u, '')
  const cells = hint.split(' · ')
  if (cells.length > 3 || !isFooterModelCell(cells[0], cells.length === 1)) return false
  let slot = 0
  for (const [index, cell] of cells.entries()) {
    if (index === 0) continue
    const cut = index === cells.length - 1
    if (cut && !cell) return true
    if (slot < 1 && FOOTER_EFFORTS.some((effort) => effort === cell || (cut && effort.startsWith(cell)))) {
      slot = 1
    } else if (slot < 2 && (FOOTER_CONTEXT.test(cell) || (cut && FOOTER_CONTEXT_CUT.test(cell)))) {
      slot = 2
    } else {
      return false
    }
  }
  return true
}

// A model with cells after it is named in full; only a last one is cut short.
function isFooterModelCell(cell: string, cut: boolean): boolean {
  if (cell.length > 60 || cell.includes('?')) return false
  const complete = FOOTER_MODEL.test(cell) && !/[-\s]$/u.test(cell) &&
    !FOOTER_MODEL_FAMILIES.some((family) =>
      family !== 'Auto' && family.toLowerCase() === cell.toLowerCase())
  return complete || (cut && (FOOTER_MODEL.test(cell) || (cell.length < 7 &&
    FOOTER_MODEL_FAMILIES.some((family) => family.toLowerCase().startsWith(cell.toLowerCase())))))
}

// The reasoning hint, cut short, or followed by a model that may itself be cut.
function isFooterReasoningModel(text: string): boolean {
  if (FOOTER_REASONING.startsWith(text)) return text.startsWith('ctrl+t')
  if (!text.startsWith(FOOTER_REASONING)) return false
  const rest = text.slice(FOOTER_REASONING.length)
  if (rest === ' ·') return true
  if (!rest.startsWith(' · ')) return false
  const model = rest.slice(3)
  return FOOTER_MODEL.test(model) ||
    (model.length < 7 && FOOTER_MODEL_FAMILIES.some((family) =>
      family.toLowerCase().startsWith(model.toLowerCase())))
}

/**
 * Whether a footer row is hint cells followed by the model, as Copilot fits
 * them on one row.
 *
 * At narrower widths it drops hint cells, and cuts the last hint and the
 * model mid-word. Every hint must still be a known cell in Copilot's order,
 * each slot at most once, and only the last may be cut short.
 */
function isTerminalCompactHintFooter(line: string): boolean {
  const trimmed = line.trim().replace(/\s+/gu, ' ')
  if (!trimmed || trimmed.length > 240) return false
  const modelAt = trimmed.search(/(?:^|\s)ctrl\+t(?:\s|$)/u)
  if (modelAt >= 0) {
    return isFooterReasoningModel(trimmed.slice(modelAt).trim()) &&
      isFooterHintSequence(trimmed.slice(0, modelAt).trim(), true)
  }
  if (isFooterHintSequence(trimmed, false)) return true
  // Copilot 1.0.98 sets its model hint straight after the hints.
  for (let at = trimmed.indexOf(' '); at > 0; at = trimmed.indexOf(' ', at + 1)) {
    if (isFooterModelHint(trimmed.slice(at + 1)) && isFooterHintSequence(trimmed.slice(0, at), true)) {
      return true
    }
  }
  return false
}

function isFooterHintSequence(hints: string, withModel: boolean): boolean {
  const cells = hints ? hints.split('·').map((cell) => cell.trim()).filter(Boolean) : []
  // Hints alone, without the model beside them, need more than one cell to be
  // told apart from a stray word.
  if (!cells.length || (!withModel && cells.length < 2)) return false
  let slot = -1
  for (const [index, cell] of cells.entries()) {
    const last = index === cells.length - 1
    const next = FOOTER_HINT_SLOTS.findIndex((candidates, position) =>
      position > slot &&
      candidates.some((candidate) => candidate === cell || (last && candidate.startsWith(cell))))
    if (next < 0) return false
    slot = next
  }
  return true
}

function isTerminalWorkspaceFooter(line: string): boolean {
  const trimmed = line.trim()
  return (
    trimmed.length > 0 &&
    trimmed.length <= 240 &&
    /(?:^|\s)@\s+files\b/iu.test(trimmed) &&
    /(?:^|\s)#\s+issues\b/iu.test(trimmed) &&
    /\bctrl\+\S+\s+show reasoning\b/iu.test(trimmed) &&
    /·\s*(?:Auto$|Claude\b|Copilot\b|Gemini\b|GPT(?:\b|-)|Grok\b|MAI\b|o\d\b|Raptor\b)/iu
      .test(trimmed)
  )
}

const DOWNLOADED_UPDATE_VERSION =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u
const DOWNLOADED_UPDATE_NOTICE = ' downloaded · next launch or /restart'

interface DownloadedUpdateCell {
  optional?: boolean
  /** Whether wrapped text could still complete this cell. Prefix-closed. */
  allows(prefix: string): boolean
  accepts(text: string): boolean
}

const exactCell = (texts: string[], optional = false): DownloadedUpdateCell => ({
  optional,
  allows: (prefix) => texts.some((text) => text.startsWith(prefix)),
  accepts: (text) => texts.includes(text),
})

const DOWNLOADED_UPDATE_NOTICE_CELL: DownloadedUpdateCell = {
  allows: (prefix) => {
    const space = prefix.indexOf(' ')
    const version = space < 0 ? prefix : prefix.slice(0, space)
    return /^(?:v[0-9A-Za-z.+-]*)?$/u.test(version) &&
      (space < 0 || DOWNLOADED_UPDATE_NOTICE.startsWith(prefix.slice(space)))
  },
  accepts: (text) => {
    if (!text.endsWith(DOWNLOADED_UPDATE_NOTICE)) return false
    const match = DOWNLOADED_UPDATE_VERSION.exec(text.slice(0, -DOWNLOADED_UPDATE_NOTICE.length))
    return Boolean(match) && !match![4]?.split('.').some((part) => /^0\d+$/u.test(part))
  },
}

// The hint cells always follow the notice in this order. Mode, permission and
// help are optional; every other word refuses the footer.
const DOWNLOADED_UPDATE_LAYOUTS: DownloadedUpdateCell[][] = [
  [DOWNLOADED_UPDATE_NOTICE_CELL],
  [
    DOWNLOADED_UPDATE_NOTICE_CELL,
    exactCell(['← open sidebar']),
    exactCell(['Interactive', 'Autopilot', 'Plan'], true),
    exactCell(['Allow All'], true),
    exactCell(['/ commands']),
    exactCell(['? help'], true),
    exactCell(['tab next tab']),
  ],
]

/**
 * Whether these rows are Copilot's downloaded-update footer row.
 *
 * The first row holds each cell's start, separated by `·`. Every continuation
 * row holds the wrapped remainders of those same cells, in the same order,
 * though not always under them, and a cell may wrap over any number of rows.
 * A wrap loses the space at its break, so each break may have been a space or
 * the middle of a word. Each cell must reproduce its exact text, so reordered,
 * repeated or unknown words refuse input.
 */
function isDownloadedUpdateFooterRows(rows: string[]): boolean {
  const [first, ...continuations] = rows
  if (!first || !/^\s*v\d/u.test(first)) return false
  const normalize = (text: string) => text.trim().replace(/\s+/gu, ' ')
  const segments = first.split('·').map(normalize)
  const tokens = continuations.map((row) => normalize(row).split(' ').filter(Boolean))
  if (tokens.some((row) => !row.length)) return false
  return DOWNLOADED_UPDATE_LAYOUTS.some((layout) => {
    const failed = new Set<string>()
    const match = (cell: number, segment: number, positions: number[]): boolean => {
      if (cell === layout.length) {
        return segment === segments.length &&
          positions.every((position, row) => position === tokens[row].length)
      }
      const key = `${cell}:${segment}:${positions.join(',')}`
      if (failed.has(key)) return false
      if (layout[cell].optional && match(cell + 1, segment, positions)) return true
      // Only the notice contains a `·` of its own.
      for (const taken of cell ? [1] : [1, 2]) {
        if (segment + taken > segments.length) continue
        const start = segments.slice(segment, segment + taken).join(' · ')
        if (layout[cell].allows(start) && wrap(cell, segment + taken, start, 0, positions)) return true
      }
      failed.add(key)
      return false
    }
    // Extends one cell through the continuation rows. Once a cell has text, it
    // ends at the first row that adds none.
    const wrap = (cell: number, segment: number, text: string, row: number, positions: number[]): boolean => {
      if (text && layout[cell].accepts(text) && match(cell + 1, segment, positions)) return true
      if (row === tokens.length) return false
      for (let end = positions[row] + 1; end <= tokens[row].length; end += 1) {
        const part = tokens[row].slice(positions[row], end).join(' ')
        const next = positions.map((position, index) => index === row ? end : position)
        const candidates = (text ? [`${text} ${part}`, `${text}${part}`] : [part])
          .filter((candidate) => layout[cell].allows(candidate))
        if (!candidates.length) break
        if (candidates.some((candidate) => wrap(cell, segment, candidate, row + 1, next))) return true
      }
      return !text && wrap(cell, segment, text, row + 1, positions)
    }
    return match(0, 0, continuations.map(() => 0))
  })
}

/** The rows of the downloaded-update footer below a composer, if any. */
function downloadedUpdateFooterBlock(lines: string[]): { start: number; end: number } | undefined {
  for (let start = 0; start < lines.length; start += 1) {
    for (let end = lines.length - 1; end >= start; end -= 1) {
      if (isDownloadedUpdateFooterRows(lines.slice(start, end + 1))) return { start, end }
    }
  }
  return undefined
}

/**
 * Whether the rows below a composer are its footer.
 *
 * Known footers are matched exactly. When Copilot itself shows the prompt has
 * the keyboard (see `composerHasFocus`), up to three rows the grammar does not
 * know yet are accepted as long as none could be anything but a footer: a
 * list or picker entry, a question, or keys offered to something else.
 */
function isTerminalComposerFooter(lines: string[], tolerateUnknown = false): boolean {
  const update = downloadedUpdateFooterBlock(lines)
  let unknownRows = 0
  return lines.every((line, index) => {
    if (update && index >= update.start && index <= update.end) return true
    const known = isKnownTerminalFooterRow(lines, index, update)
    if (known || !tolerateUnknown || !isUnrecognizedFooterRow(line)) return known
    unknownRows += 1
    return unknownRows <= UNRECOGNIZED_FOOTER_ROWS
  })
}

// A question or a choice in a status is something waiting for an answer, not
// work going on.
const FOOTER_QUESTION = /\?|\[[^\]]*\/[^\]]*\]|\([^)]*\/[^)]*\)|\b(?:y|yes)\s*\/\s*(?:n|no)\b/iu
const FOOTER_QUEUE_KEYS = ['ctrl+q enqueue', 'ctrl+enter enqueue']

interface CopilotBusyRow {
  /** `clear`: Copilot's offer to clear the prompt's text, at a live prompt. */
  kind: 'working' | 'background' | 'clear'
  /** The status after the spinner as drawn, cut to fit; none without a spinner. */
  status?: string
  /** Copilot draws no interrupt key on its wait for background shells. */
  keyless?: true
}

/**
 * What Copilot 1.0.106's busy row offers Ctrl+C for: `working` while a turn
 * runs, `background` once only background agents are left and a message
 * starts a new turn, `clear` where it clears the prompt's text (1.0.129 at a
 * prompt holding text, idle or beside background agents), or undefined for
 * any other row.
 *
 * The row is the hints, a spinner and status, Ctrl+C and its word, the queue
 * key while the prompt holds text, then the model hint. To fit, Copilot
 * shrinks the status to its spinner or to nothing, wraps the word and the
 * queue key away or cuts them mid-word, and drops the hints; `clear input` is
 * known down to `clear`. Ctrl+C leaving shell mode is not this row. From
 * Copilot 1.0.123 the wait for background shells draws it without Ctrl+C.
 */
function copilotBusyRow(line: string): CopilotBusyRow['kind'] | undefined {
  return parseCopilotBusyRow(line)?.kind
}

function parseCopilotBusyRow(line: string): CopilotBusyRow | undefined {
  const row = line.trim().replace(/\s+/gu, ' ')
  if (!row || row.length > 240) return undefined
  const key = [...row.matchAll(/(?:^|\s)ctrl\+c(?=\s|$)/gu)].at(-1)
  if (!key) return parseBackgroundShellsWaitRow(row)
  const head = row.slice(0, key.index).trim()
  const spinner = head.search(/[●○◉◎]/u)
  const hints = spinner < 0 ? head : head.slice(0, spinner).trim()
  if (hints && !(hints.endsWith('·') && isFooterHintSequence(hints.slice(0, -1), true))) {
    return undefined
  }
  if (spinner >= 0 && FOOTER_QUESTION.test(head.slice(spinner + 1))) return undefined
  const status = spinner < 0 ? undefined : head.slice(spinner + 1).trim()
  const words = row.slice(key.index + key[0].length).split(' ').filter(Boolean)
  for (let at = 0; at <= words.length; at += 1) {
    const model = words.slice(at).join(' ')
    if (model && !isFooterModelHint(model) && !isFooterReasoningModel(model)) continue
    const [action, queue, ...more] = words.slice(0, at).join(' ').split(/\s*·\s*/u)
    if (more.length || (queue && !FOOTER_QUEUE_KEYS.some((hint) => hint.startsWith(queue)))) {
      continue
    }
    if (!action || 'interrupt'.startsWith(action)) return { kind: 'working', status }
    if ('stop agents'.startsWith(action)) return { kind: 'background', status }
    if (action.length >= 'clear'.length && 'clear input'.startsWith(action)) return { kind: 'clear', status }
  }
  return undefined
}

// A turn can end with shells it started still running. Copilot then keeps its
// busy row and interrupt key, with this status cut to fit like any other: to a
// prefix ending in `…`, to its spinner, or to nothing, beside cells for the
// time it has waited and the output so far. Cut that far, the row cannot tell
// the wait from other work, so the event log has to. Copilot 1.0.123 and later
// drop the interrupt key from this wait's row; see
// parseBackgroundShellsWaitRow.
const BACKGROUND_SHELLS_STATUS = 'Waiting for background shells'
const BACKGROUND_AGENTS_STATUS = 'Waiting for background agents'
// A cell after a busy row's status: the time spent, the output size, or a
// count, such as `1m 06s`, `136 B`, `1.8 KiB` or `8`. Copilot cuts the last
// one anywhere to fit, such as `5.3 Ki`, `5.` or `2m 5`.
const BUSY_ROW_DETAIL = /^\d+(?:\.\d*)?(?: ?(?:[KMG](?:iB?|B)?|B))?$|^\d+(?:\.\d+)? ?[hms](?: \d+ ?[hms])*(?: \d+)?$/u

/**
 * Copilot 1.0.123 and later draw the wait for background shells without the
 * interrupt key: the hints, a spinner and the status with its cells, the queue
 * key while the prompt holds text, then the model hint. Without the key, only
 * the status marks it, so a row naming anything else, or cut to its spinner,
 * is not read as one. To fit the queue key after the hints, Copilot can cut the
 * status away, spinner and all; that key without Ctrl+C is then the mark, since
 * every other row that offers it keeps Ctrl+C. It reads as the keyed row did,
 * as work the event log has to tell apart from the wait.
 */
function parseBackgroundShellsWaitRow(row: string): CopilotBusyRow | undefined {
  const spinner = row.search(/[●○◉◎]/u)
  const start = spinner < 0 ? row.search(/(?<=· )ctrl\+/u) : spinner
  if (start < 0) return undefined
  const hints = row.slice(0, start).trim()
  if (hints && !(hints.endsWith('·') && isFooterHintSequence(hints.slice(0, -1), true))) {
    return undefined
  }
  const after = row.slice(spinner < 0 ? start : start + 1)
  if (FOOTER_QUESTION.test(after)) return undefined
  const words = after.split(' ').filter(Boolean)
  for (let at = words.length; at >= 0; at -= 1) {
    const model = words.slice(at).join(' ')
    if (model && !isFooterModelHint(model) && !isFooterReasoningModel(model)) continue
    let status = words.slice(0, at).join(' ')
    let queued = false
    const queueAt = status.search(/(?:^|\s)ctrl\+/u)
    if (queueAt >= 0) {
      const queue = status.slice(queueAt).trim()
      if (!FOOTER_QUEUE_KEYS.some((hint) => hint.startsWith(queue))) continue
      // Cut to `ctrl+`, it could be the interrupt key.
      queued = queue !== 'ctrl+'
      status = status.slice(0, queueAt).trim()
    }
    const wait = { kind: 'working' as const, status, keyless: true as const }
    const shown = busyRowStatus(wait)
    if ((shown || queued) && BACKGROUND_SHELLS_STATUS.startsWith(shown)) return wait
  }
  return undefined
}

/**
 * What a busy row says is going on, without the cells after it or the `…`
 * that marks it cut short; empty once Copilot cut it away.
 */
function busyRowStatus(row: CopilotBusyRow): string {
  const cells = (row.status ?? '').replace(/\s*·$/u, '').split(' · ')
  while (cells.length > 1 && BUSY_ROW_DETAIL.test(cells.at(-1)!)) cells.pop()
  return cells.join(' · ').replace(/…$/u, '').trimEnd()
}

/**
 * How the footer reads when it names nothing running but, at most, Copilot's
 * wait for background shells: `shells` for a busy row that may be that wait,
 * `idle` for no work at all. Anything else is undefined, background agents
 * included: they hold queued text however idle their prompt looks. The prompt
 * is not read.
 */
function idleButForBackgroundShells(pane: string): 'idle' | 'shells' | undefined {
  const controls = terminalControlLines(pane).slice(-6)
  const footer = controls.join(' ')
  // An older Copilot's Esc key for work, and background agents.
  if (/esc\s+(?:interrupt|edit\s+prompt)|\bstop\s+ag|Waiting for background a/i.test(footer)) {
    return undefined
  }
  let shells = false
  for (const line of controls) {
    const row = parseCopilotBusyRow(line)
    if (!row) continue
    if (row.kind !== 'working' || !BACKGROUND_SHELLS_STATUS.startsWith(busyRowStatus(row))) {
      return undefined
    }
    shells = true
  }
  return shells ? 'shells' : 'idle'
}

/** Whether the only work the pane's footer shows is the wait for background shells. */
export function terminalWorkIsOnlyBackgroundShells(pane: string): boolean {
  return idleButForBackgroundShells(pane) === 'shells'
}

/**
 * Whether the pane shows Copilot still at work: a turn, background agents, or
 * its wait for background shells. Queued text stays held while it does.
 */
export function terminalHoldsQueuedText(pane: string): boolean {
  const controls = terminalControlLines(pane).slice(-6)
  return isTerminalAgentWorking(pane) || idleButForBackgroundShells(pane) === 'shells' ||
    // Their footer, an older Copilot's `esc esc stop agents` included.
    /\bstop\s+ag|Waiting for background a/i.test(controls.join(' ')) ||
    controls.some((line) => {
      const row = parseCopilotBusyRow(line)
      // The offer to stop them or, beside a draft, their status, cut or whole.
      const status = row?.kind === 'clear' ? busyRowStatus(row) : ''
      return row?.kind === 'background' || (status !== '' && BACKGROUND_AGENTS_STATUS.startsWith(status))
    })
}

/**
 * Whether the pane agrees with Copilot's prompt being free while it waits only
 * for background shells that outlived its turn: a busy row that may be that
 * wait, nothing else running, and a live, empty prompt with nothing open over
 * it. Copilot takes a message sent then as it would a steer. A row cut to its
 * spinner agrees with any work, so only the event log can say the wait is the
 * shells'.
 */
export function terminalMayBeWaitingForBackgroundShells(pane: string): boolean {
  return idleButForBackgroundShells(pane) === 'shells' &&
    terminalInputReady(pane, true) &&
    !composerHoldsText(pane)
}

/**
 * The same, but with the prompt holding readable text, as a paste Copilot drew
 * too late to be sent leaves it. Only the event log can say the wait is the
 * shells', and so whether that draft may be cleared to replace it.
 */
export function terminalDraftMayBeBesideBackgroundShells(pane: string): boolean {
  return idleButForBackgroundShells(pane) === 'shells' &&
    terminalInputReady(pane, true) &&
    composerText(pane) !== undefined &&
    composerHoldsText(pane)
}

/**
 * The pane, when queued text may still go in beside background shells: the
 * event log finds the turn over with no background agent, and then a pane
 * captured after that reading shows a live prompt with nothing open over it,
 * a footer naming no other work and no background agents, and a busy row only
 * while a shell is running. Read in that order, nothing opened over the prompt
 * while the log was read goes unseen, and the keys follow the capture. A
 * question opened since would take the text as its answer, and once its
 * freeform answer holds that text it no longer reads as a question, so the
 * prompt itself has to be found. Undefined when the text may not go in.
 */
async function backgroundShellsAllow(
  capture: () => Promise<string>,
  backgroundShellsOnly: NonNullable<TerminalSendOptions['backgroundShellsOnly']>,
): Promise<string | undefined> {
  const log = await backgroundShellsOnly.eventLog()
  if (!log.turnOver) return undefined
  const pane = await capture()
  if (!terminalInputReady(pane, true)) return undefined
  const reading = idleButForBackgroundShells(pane)
  return reading === 'idle' || (reading === 'shells' && log.shellsRunning) ? pane : undefined
}

/**
 * Reads the pane for a replacement to act on, and whether its busy row is only
 * Copilot's wait for background shells by the evidence. Only a busy pane has
 * the log read, and then, as backgroundShellsAllow does, the pane is captured
 * again after it and that later capture is returned. When the evidence fails,
 * the first capture comes back, busy and with besideShells false, so the
 * caller refuses it.
 */
async function captureForReplacement(
  target: string,
  backgroundShellsOnly: TerminalSendOptions['backgroundShellsOnly'],
  timeout?: number,
): Promise<{ pane: string; besideShells: boolean }> {
  const pane = await capturePane(target, timeout)
  if (!backgroundShellsOnly || !isTerminalAgentWorking(pane)) {
    return { pane, besideShells: false }
  }
  const after = await backgroundShellsAllow(() => capturePane(target, timeout), backgroundShellsOnly)
  return after === undefined ? { pane, besideShells: false } : { pane: after, besideShells: true }
}

function isKnownTerminalFooterRow(
  lines: string[],
  index: number,
  update: { start: number; end: number } | undefined,
): boolean {
  const line = lines[index]
  const availableUpdate =
    /\/update\b/u.test(line) && /\bv?\d+\.\d+\.\d+[\w.-]*\s+available\b/i.test(line)
  // A version-led row that is not an exact update footer is never chrome,
  // even when it also carries familiar command hints.
  if (/^\s*v\d/u.test(line) && !availableUpdate) return false
  // While a turn runs, Copilot 1.0.96 puts its status and the interrupt key
  // ahead of the reasoning/model hint on one row, and cuts the model or its
  // context to fit. Anything after the interrupt key must be that hint.
  // Copilot 1.0.98 offers to edit the prompt before the turn gets going, adds
  // its queue key while the prompt holds text, and draws its own model hint.
  const working = /^(.*?)\besc\s+(?:interrupt|edit\s+prompt)\b(.*)$/iu.exec(line)
  if (working) {
    // The status ahead of the key says what the agent is doing.
    if (FOOTER_QUESTION.test(working[1])) return false
    const rest = working[2].trim().replace(/\s+/gu, ' ')
      .replace(/^·\s*ctrl\+q\s+enqueue(?:\s|$)/u, '').trim()
    return !rest || isFooterReasoningModel(rest) || isFooterModelHint(rest)
  }
  // Once a turn hands its work to background agents and ends, Copilot 1.0.101
  // keeps its prompt open and offers only to stop them; a message sent then
  // starts a new turn. Anything after that key must be the model hint.
  const background =
    /^\s*[●○◉◎]\s+Waiting for background agents(?:\s+·\s+\d+(?:\.\d+)?\s?[KMG]?B)?\s+esc\s+esc\s+stop\s+agents\b(.*)$/u.exec(line)
  if (background) {
    const rest = background[1].trim().replace(/\s+/gu, ' ')
    return !rest || isFooterReasoningModel(rest) || isFooterModelHint(rest)
  }
  // Copilot 1.0.106 names Ctrl+C instead, for either.
  if (copilotBusyRow(line)) return true
  // Hint rows are judged by the hint grammar alone rather than by the looser
  // patterns below, so reordered or unknown cells refuse input.
  if (isTerminalHintRow(line)) {
    return isTerminalCompactHintFooter(line) ||
      isTerminalWorkspaceFooter(line) ||
      /^\s*\/\s*commands\s*$/u.test(line)
  }
  // Nothing the update footer draws continues below it, so an arrow-led
  // line there is not footer chrome.
  const chrome = isTerminalChrome(line) &&
    !(update && index > update.end && /^\s*[←↑↓→]/u.test(line))
  return chrome ||
    isTerminalContextFooter(line) ||
    isTerminalModelFooter(line, lines[index - 1]) ||
    isTerminalCompactHintFooter(line) ||
    isTerminalWorkspaceFooter(line) ||
    /^\s*Changes\s+\+\d+\s+-\d+\s*$/u.test(line) ||
    /^\s*\/\s*commands(?:\s|$)/u.test(line) ||
    /\besc\s+interrupt\b/i.test(line) ||
    availableUpdate
}

/** The most footer rows that may go unrecognised below a focused composer. */
const UNRECOGNIZED_FOOTER_ROWS = 3

/**
 * Whether a row gives a single letter key a job, written as a shortcut hint:
 * `press y`, `y to keep`, `[y] keep`, or a lone lower-case letter before a
 * word, such as `y keep the file`. Capitalised prose (`A new version`) and the
 * article inside a sentence (`open a file`) are words, not keys.
 */
function hasPlainKeyHint(row: string): boolean {
  if (/\b(?:press|hit|type)\s+\p{L}\b/iu.test(row)) return true
  if (/(?:^|[\s·(])\p{L}\s+to\s+\p{L}/u.test(row)) return true
  if (/[[(<‹`'"]\p{L}[\])>›`'"]/u.test(row)) return true
  return row.split('·').some((cell) => {
    const text = cell.trim()
    return /^\p{Ll}\s+\p{Ll}/u.test(text) ||
      /\s(?!a\s)\p{Ll}\s+\p{Ll}/u.test(text)
  })
}

/**
 * Whether a row the footer grammar does not know could only be footer text.
 *
 * This app gives a composer pasted text, Enter, Ctrl+Q and Ctrl+U. A row is
 * refused if it gives any of those, or any plain key, a job; asks anything;
 * names an action that answers, commits or destroys something; or is an entry
 * in a list, picker or form. What is left is labels, the model, notices and
 * hints for shortcuts this app never sends.
 */
function isUnrecognizedFooterRow(line: string): boolean {
  const trimmed = line.trim().replace(/\s+/gu, ' ')
  if (!trimmed) return true
  if (trimmed.length > 240) return false
  // An entry in a list, picker or form.
  if (/^(?:[❯›>▸▶►●○◉◎◯☐☑☒✓✔✗✘•*+-]|\[.?\]|\(.?\)|\d+[.)])(?:\s|$)/u.test(trimmed)) return false
  // An entry in the command, file or issue picker.
  if (/^[/@#][\p{L}\p{N}_-]/u.test(trimmed)) return false
  // A question anywhere, or a prompt for an answer. A `? help` cell names the
  // key rather than asking.
  if (/:$/u.test(trimmed)) return false
  if (/\?/u.test(trimmed.replace(/(?:^|·)\s*\?\s+\p{L}/gu, ''))) return false
  // Answers to choose between.
  if (/\[[^\]]*\/[^\]]*\]|\([^)]*\/[^)]*\)|\b(?:y|yes)\s*\/\s*(?:n|no)\b/iu.test(trimmed)) return false
  // Moving through a list.
  if (/[↑↓]\s*\/?\s*[↑↓]|[←→]\s*\/?\s*[←→]/u.test(trimmed)) return false
  // A job for a key this app sends, for Escape, or for a plain key.
  if (/(?:^|[\s·(])(?:enter|return|⏎|↵|space|esc|escape|backspace|ctrl\+[qucdjm])(?=[\s·),]|$)/iu.test(trimmed)) return false
  if (hasPlainKeyHint(trimmed)) return false
  // An action that answers, commits or destroys something.
  return !/\b(?:abort|accept|approve|cancel|clear|confirm|continue|decline|delete|deny|deploy|destroy|discard|erase|exit|force|install|kill|merge|no|overwrite|proceed|publish|purge|push|quit|reject|remove|reset|retry|revert|submit|trust|undo|uninstall|wipe|yes)\b/iu
    .test(trimmed)
}

function composerRowText(line: string, frame: TerminalComposerFrame, right = true): string {
  if (frame.flat) return line.trim()
  // A frame found by the cursor may draw its sides with any line character.
  const [leading, trailing] = frame.marker === undefined
    ? [/^\s*[\u2502\u2503\u257d\u257f]\s?/u, /[\u2502\u2503\u257d\u257f]\s*$/u]
    : [/^\s*[\u2500-\u259f]\s?/u, /[\u2500-\u259f]\s*$/u]
  const row = line.replace(leading, '')
  return (right ? row.replace(trailing, '') : row).trim()
}

/**
 * Whether a frame draws a right side: its top row ends in a corner, not in
 * its fill. Without one, a line character at a row's end was typed.
 */
function composerHasRightSide(lines: string[], frame: TerminalComposerFrame): boolean {
  const edge = lines[frame.top]?.trim() ?? ''
  return !frame.flat && edge.length > 1 && edge.at(-1) !== edge.at(-2)
}

function composerFrameText(
  lines: string[],
  frame: TerminalComposerFrame,
): string {
  const right = composerHasRightSide(lines, frame)
  return lines.slice(frame.top + 1, frame.bottom)
    .map((line) => composerRowText(line, frame, right))
    .join(' ')
    .trim()
}

function flatComposerFrame(
  lines: string[],
  requireLive = true,
  tolerateUnknownFooter = false,
): TerminalComposerFrame | undefined {
  // Free-text form fields share the flat frame and prompt marker, but their
  // accept/cancel controls still own the keyboard.
  if (requireLive && hasTerminalFormFooter(lines)) {
    return undefined
  }
  for (let bottom = lines.length - 1; bottom >= 0; bottom -= 1) {
    if (
      !FLAT_COMPOSER_EDGE.test(lines[bottom]) ||
      (requireLive &&
        !isTerminalComposerFooter(lines.slice(bottom + 1), tolerateUnknownFooter))
    ) {
      continue
    }
    for (let top = bottom - 1; top >= 0; top -= 1) {
      if (!FLAT_COMPOSER_EDGE.test(lines[top])) {
        continue
      }
      // Text inside the prompt is indented, so the first edge after its top
      // closes it; a divider drawn below follows.
      const edge = lines.findIndex((line, index) => index > top && FLAT_COMPOSER_EDGE.test(line))
      // Everything below the true edge is footer, save the divider itself.
      if (requireLive && edge < bottom &&
          !isTerminalComposerFooter([...lines.slice(edge + 1, bottom), ...lines.slice(bottom + 1)], tolerateUnknownFooter)) {
        continue
      }
      const frame = { top, bottom: edge, flat: true }
      const promptMarker = PROMPT_MARKER.exec(composerFrameText(lines, frame))?.[1]
      if (promptMarker) {
        return { ...frame, promptMarker }
      }
    }
  }
  return undefined
}

function boxedComposerFrame(
  lines: string[],
  requireLive = true,
  tolerateUnknownFooter = false,
): TerminalComposerFrame | undefined {
  const top = lines.findLastIndex((line) => COMPOSER_TOP.test(line))
  if (top < 0) {
    return undefined
  }
  const bottom = lines.findIndex(
    (line, index) => index > top && COMPOSER_EDGE.test(line),
  )
  const heavy = lines[top].trimStart().startsWith('╻')
  if (
    bottom < 0 ||
    !lines[bottom].trimStart().startsWith(heavy ? '╹' : '╰') ||
    !lines.slice(top + 1, bottom).some((line) => /^\s*[│┃╽╿]/u.test(line)) ||
    (requireLive &&
      !isTerminalComposerFooter(lines.slice(bottom + 1), tolerateUnknownFooter))
  ) {
    return undefined
  }
  const frame = { top, bottom, flat: false }
  const text = composerFrameText(lines, frame)
  const promptMarker = heavy ? '' : PROMPT_MARKER.exec(text)?.[1] ?? ''
  // Rounded frames also surround dialog fields. Only the legacy prompt
  // marker or its exact placeholder identifies one as a composer.
  if (
    requireLive && !heavy && !promptMarker &&
    !COMPOSER_PLACEHOLDERS.some((placeholder) => placeholder.test(text))
  ) {
    return undefined
  }
  return { ...frame, promptMarker }
}

/**
 * The composer, however Copilot draws it: the lowest region between two rows
 * of line characters with only benign footer below it, whose first row opens
 * with a prompt marker or shows the empty-composer placeholder.
 *
 * Consulted only for lines the cursor was seen in a prompt for (see
 * `composerFocusedPanes`), so a new rule or marker character does not stop
 * input the way a new footer once did.
 */
function cursorComposerFrame(lines: string[]): TerminalComposerFrame | undefined {
  if (hasTerminalFormFooter(lines)) return undefined
  for (let bottom = lines.length - 1; bottom > 1; bottom -= 1) {
    if (
      !COMPOSER_RULE.test(lines[bottom]) ||
      !isTerminalComposerFooter(lines.slice(bottom + 1), true)
    ) {
      continue
    }
    const top = lines.findLastIndex(
      (line, index) => index < bottom && COMPOSER_RULE.test(line),
    )
    if (top < 0) return undefined
    const inner = lines.slice(top + 1, bottom).filter((line) => line.trim())
    if (!inner.length) continue
    const flat = !inner.every((line) => COMPOSER_SIDE_BAR.test(line.trim()))
    const text = composerFrameText(lines, { top, bottom, flat, marker: '' })
    const marker = COMPOSER_MARKER.exec(text)?.[1]
    // Copilot's shell mode marks its prompt with `!`; Enter there runs the
    // text as a shell command.
    if (marker === '!') return undefined
    if (marker) return { top, bottom, flat, marker }
    if (COMPOSER_PLACEHOLDERS.some((placeholder) => placeholder.test(text))) {
      return { top, bottom, flat, marker: '' }
    }
  }
  return undefined
}

/**
 * The composer frame. `focused` says the cursor was seen in the prompt for
 * exactly these lines, which admits footers and frame glyphs the grammar does
 * not know.
 */
function terminalComposerFrame(
  lines: string[],
  requireLive = true,
  focused = false,
): TerminalComposerFrame | undefined {
  const flat = flatComposerFrame(lines, requireLive, focused)
  const boxed = boxedComposerFrame(lines, requireLive, focused)
  const known = !flat
    ? boxed
    : !boxed || flat.bottom > boxed.bottom
      ? flat
      : boxed
  return known || !focused ? known : cursorComposerFrame(lines)
}

function hasLiveTerminalComposer(pane: string): boolean {
  return terminalComposerFrame(pane.split('\n'), true, composerFocusWitnessed(pane)) !== undefined
}

// Copilot shows the terminal cursor on its prompt row only while the prompt
// has the keyboard; its forms and pickers hide the cursor. That is the CLI's
// own word on who owns input, and it does not change when the footer does.
//
// Captures taken through `capturePane` read the cursor in the same tmux
// command, and a pane whose cursor sat in a composer with a footer or frame
// glyphs the grammar does not know is remembered here, by its exact text. The
// same text with the prompt not focused would have to look different, since
// whatever took the keyboard draws itself. Panes that never came from such a
// capture are judged by the grammar alone.
const composerFocusedPanes = new Set<string>()
const COMPOSER_FOCUS_MEMORY = 64

function composerFocusWitnessed(pane: string): boolean {
  return composerFocusedPanes.has(pane)
}

function rememberComposerFocus(pane: string): void {
  composerFocusedPanes.delete(pane)
  composerFocusedPanes.add(pane)
  while (composerFocusedPanes.size > COMPOSER_FOCUS_MEMORY) {
    composerFocusedPanes.delete(composerFocusedPanes.values().next().value!)
  }
}

const reportedUnknownShapes = new Set<string>()
const REPORTED_SHAPE_MEMORY = 256

// Once per shape (digits aside) for as long as the shape is among the most
// recent ones. Returns whether it was logged.
function reportOnce(shape: string, message: string): boolean {
  const key = shape.replace(/\d+/gu, '#')
  if (reportedUnknownShapes.has(key)) return false
  reportedUnknownShapes.add(key)
  while (reportedUnknownShapes.size > REPORTED_SHAPE_MEMORY) {
    reportedUnknownShapes.delete(reportedUnknownShapes.values().next().value!)
  }
  console.warn(message)
  return true
}

/**
 * Logs a footer that was accepted without being recognised, once per shape
 * (digits aside) for as long as the shape is among the most recent ones.
 * Returns whether it was logged.
 */
export function reportUnrecognisedFooter(footer: string): boolean {
  if (!footer) return false
  return reportOnce(
    `footer ${footer}`,
    `Copilot drew a footer this version does not recognise; input was allowed because the cursor was in its prompt: ${footer}`,
  )
}

/** Logs a composer frame found only by the cursor, once per shape. */
export function reportUnrecognisedComposer(shape: string): boolean {
  return reportOnce(
    `composer ${shape}`,
    `Copilot drew a prompt this version does not recognise; input was allowed because the cursor was in it: ${shape}`,
  )
}

/**
 * Whether the cursor sits inside a composer whose footer, however unfamiliar,
 * holds nothing that could own the keyboard. The composer may be drawn with
 * rule and marker characters the grammar does not know.
 *
 * `rows` is the visible screen, one row per line, so `cursorY` indexes it.
 */
export function composerHasFocus(
  rows: readonly string[],
  cursorVisible: boolean,
  cursorY: number,
): boolean {
  if (!cursorVisible || cursorY < 0 || cursorY >= rows.length) return false
  const lines = [...rows]
  if (hasTerminalFormFooter(lines)) return false
  const frame = terminalComposerFrame(lines, true, true)
  if (!frame || cursorY <= frame.top || cursorY >= frame.bottom) return false
  // A frame found by the cursor alone could be a dialog's text field, which
  // names its keys below the field. A composer holds nothing after the
  // cursor, so anything there is judged as footer, within the same limit.
  return frame.marker === undefined ||
    isTerminalComposerFooter([
      ...lines.slice(cursorY + 1, frame.bottom).map((line) => composerRowText(line, frame)),
      ...lines.slice(frame.bottom + 1),
    ], true)
}

// Logs what about a focused composer the grammar did not know: its frame
// glyphs, its footer, or both.
function reportUnrecognisedComposerParts(rows: readonly string[]): void {
  const lines = [...rows]
  const frame = terminalComposerFrame(lines, true, true)
  if (!frame) return
  if (frame.marker !== undefined) {
    const edge = (line: string) => line.trim()[0] ?? ''
    const sides = frame.flat
      ? ''
      : ` sides ${edge(lines.slice(frame.top + 1, frame.bottom).find((line) => line.trim()) ?? '')}`
    reportUnrecognisedComposer(
      `rules ${edge(lines[frame.top])}/${edge(lines[frame.bottom])}${sides} marker ${frame.marker || '(none)'}`,
    )
  }
  const footer = lines.slice(frame.bottom + 1)
  if (!isTerminalComposerFooter(footer)) {
    reportUnrecognisedFooter(
      footer.map((line) => line.trim()).filter(Boolean).join(' | '),
    )
  }
}

export function terminalInputReady(pane: string, allowWorking = false): boolean {
  return (
    hasLiveTerminalComposer(pane) &&
    (allowWorking || !isTerminalAgentWorking(pane)) &&
    nothingOpenOverPrompt(pane) &&
    // Copilot offers to clear the prompt only while it holds text.
    (!terminalControlLines(pane).slice(-6).some((line) => copilotBusyRow(line) === 'clear') ||
      composerHoldsText(pane))
  )
}

// A picker's or confirmation's own selection hint, as Copilot draws it, whole
// or cut anywhere after its Enter key.
const SELECTION_HINT = /(?:↑\/↓|←\/→)\s+to\s+(?:select|navigate|choose)\b.*·\s*enter\b/iu

function nothingOpenOverPrompt(pane: string): boolean {
  return (
    // Below the composer only: the transcript and the prompt's own text may
    // quote a hint.
    !terminalControlLines(pane, true).some((line) => SELECTION_HINT.test(line)) &&
    !isTerminalOverlay(pane) &&
    !isTerminalSessionInUseConflict(pane) &&
    !isTerminalDesktopInstallPrompt(pane) &&
    !parseTerminalPermission(pane) &&
    !readTerminalPlanFrame(pane) &&
    !hasTerminalQuestionFrame(pane) &&
    !parseTerminalFormPrompt(pane)
  )
}

function stripTerminalStatus(pane: string): string[] {
  const lines = pane.split('\n').map((line) => line.trimEnd())
  const composer = terminalComposerFrame(lines, true, composerFocusWitnessed(pane))
  if (!composer) {
    return lines
  }
  const status = composer.flat && composer.top > 0 &&
    FLAT_COMPOSER_STATUS.test(lines[composer.top - 1])
    ? composer.top - 1
    : composer.top
  return lines.slice(0, status)
}

function terminalControlLines(pane: string, belowComposerOnly = false): string[] {
  const lines = pane.split('\n')
  while (lines.length > 0 && !lines[lines.length - 1].trim()) {
    lines.pop()
  }
  const liveComposer = terminalComposerFrame(lines, true, composerFocusWitnessed(pane))
  if (liveComposer) {
    return lines.slice(liveComposer.bottom + 1)
  }
  // The bottom of the CLI composer separates transcript/draft text from the
  // controls that own the keyboard. Rounded dialog borders are not composers.
  const composer = lines.findLastIndex((line) =>
    /^\s*╹[\u2580-\u259f\u2500-\u257f]*\s*$/u.test(line),
  )
  const repaint = lines.findLastIndex((line) =>
    /^\s*╻[\u2580-\u259f\u2500-\u257f]*\s*$/u.test(line),
  )
  const bottom = Math.max(composer, repaint)
  return bottom < 0 && belowComposerOnly ? [] : lines.slice(bottom + 1)
}

export function hasClippedTerminalFormFooter(pane: string): boolean {
  if (hasLiveTerminalComposer(pane)) return false
  return hasTerminalFormFooter(terminalControlLines(pane))
}

function hasTerminalFormFooter(rawLines: readonly string[]): boolean {
  return terminalFormFooterStart(rawLines) !== undefined
}

function terminalFormFooterStart(rawLines: readonly string[]): number | undefined {
  const lines = rawLines.map(cleanDialogLine)
  while (lines.length && (!lines.at(-1) || /^[─━]+$/u.test(lines.at(-1)!))) lines.pop()
  const trailing: string[] = []
  // Only adjacent control words can belong to the wrapped footer. Blank
  // lines, quotations and transcript text cannot bridge otherwise valid hints.
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index]
    if (!line || !line.split(/[\s·]+/u).filter(Boolean).every((word) =>
      /^(?:↑\/↓|select|space|toggle|enter|accept|tab|next|shift\+tab|prev|ctrl\+d|decline|esc|cancel)$/u.test(word))) break
    trailing.unshift(line)
    if (trailing.length > 6) return undefined
  }
  const footer = trailing.join(' ').replace(/\s+/gu, ' ')
  if (footer.length > 240) return undefined
  const controls = footer.split(/\s*·\s*/u)
  return controls.includes('enter accept') && controls.at(-1) === 'esc cancel' &&
    new Set(controls).size === controls.length &&
    controls.every((control) =>
      /^(?:↑\/↓ select|space toggle|enter accept|tab next|shift\+tab prev|ctrl\+d decline|esc cancel)$/u.test(control))
    ? lines.length - trailing.length
    : undefined
}

// A full-screen view replaces the transcript and is driven by keystrokes, so
// there is nothing useful to copy into the conversation. Its footer advertises
// the keys it accepts, which is the most reliable signal available.
export function isTerminalOverlay(pane: string): boolean {
  const controls = terminalControlLines(pane)
  return parseTerminalFormPrompt(controls.join('\n')) || hasTerminalOverlayKeys(controls)
}

function hasTerminalOverlayKeys(controls: readonly string[]): boolean {
  const tail = controls.slice(-6).join(' ')
  // Footers phrase these as either "esc close" or "esc to cancel", so the
  // connecting word is optional.
  const hints = [
    /esc\s+(?:to\s+)?(?:close|cancel|back|exit|dismiss)/i,
    /↑\/↓\s*(?:to\s+)?navigate/i,
    /tab\s+(?:to\s+)?(?:switch|next|context)/i,
    /enter\s+(?:to\s+)?(?:edit|select|confirm|save|apply)/i,
    /←\/→\s*(?:to\s+)?\w+/i,
  ]
  return hints.filter((hint) => hint.test(tail)).length >= 2
}

// The CLI only offers to interrupt while the agent is working, so this marks
// the frames whose new lines belong to a turn rather than to a command. Just
// after a prompt is sent, Copilot 1.0.98 offers to edit it instead. Copilot
// 1.0.106 offers Ctrl+C, which counts only on the busy row its grammar knows:
// at a prompt that is not working, Ctrl+C clears it or starts quitting.
export function isTerminalAgentWorking(pane: string): boolean {
  return terminalControlsShowWork(terminalControlLines(pane))
}

function terminalControlsShowWork(rows: readonly string[]): boolean {
  const controls = rows.slice(-6)
  return /esc\s+(?:interrupt|edit\s+prompt)/i.test(controls.join(' ')) ||
    controls.some((line) => copilotBusyRow(line) === 'working')
}

// Work Copilot offers its interrupt key for. Its keyless wait for background
// shells is left to the event log: at a prompt no turn holds, Ctrl+C clears a
// draft or starts quitting.
function terminalControlsOfferInterrupt(rows: readonly string[]): boolean {
  const controls = rows.slice(-6)
  return /esc\s+(?:interrupt|edit\s+prompt)/i.test(controls.join(' ')) ||
    controls.some((line) => {
      const row = parseCopilotBusyRow(line)
      return row?.kind === 'working' && !row.keyless
    })
}

/**
 * Whether the pane itself says the agent is idle: a live prompt and footer
 * exactly as the grammar knows them, with no interrupt key offered. Anything
 * else leaves the question to Copilot's event log.
 */
export function isTerminalVisiblyIdle(pane: string): boolean {
  return terminalComposerFrame(pane.split('\n')) !== undefined &&
    !isTerminalAgentWorking(pane)
}

function isTerminalLoading(pane: string): boolean {
  return /[◉◎]\s*Loading:/i.test(
    terminalControlLines(pane).slice(-6).join(' '),
  )
}

/**
 * Output a slash command added to the pane, or undefined when it produced
 * none. Compares against the frame captured before the command was sent so a
 * redraw of existing content is not mistaken for a response.
 */
// Panels draw borders and bullets that shift between frames, so lines are
// compared in this normalised form rather than as captured.
function normaliseOutputLine(line: string): string {
  return cleanDialogLine(line).replace(/^\s*[●•]\s*/u, '').trim()
}

export function terminalCommandOutput(
  before: string,
  after: string,
  command: string,
): string | undefined {
  // Counted rather than a set: running a command twice prints the same text
  // again, and membership alone would discard the second response entirely.
  const seen = new Map<string, number>()
  for (const line of stripTerminalStatus(before)) {
    const key = normaliseOutputLine(line)
    if (key) {
      seen.set(key, (seen.get(key) || 0) + 1)
    }
  }
  const echo = command.trim().toLowerCase()
  const added: string[] = []
  let afterTip = false
  for (const line of stripTerminalStatus(after)) {
    // The startup tip wraps onto an indented continuation line, which is only
    // chrome directly beneath the tip itself.
    if (afterTip && /^\s*└\s/u.test(line)) {
      continue
    }
    if (isTerminalChrome(line)) {
      afterTip = /^\s*[●•]?\s*Tip:\s/u.test(line)
      continue
    }
    afterTip = false
    const cleaned = normaliseOutputLine(line)
    if (!cleaned || cleaned.toLowerCase() === echo) {
      continue
    }
    const remaining = seen.get(cleaned)
    if (remaining) {
      seen.set(cleaned, remaining - 1)
      continue
    }
    added.push(cleaned)
  }
  if (added.length === 0) {
    return undefined
  }
  return added.join('\n')
}

/**
 * True while the agent is showing its structured form. The header is what the
 * CLI prints above the field tabs, and the key hints are what it prints
 * below them.
 */
/**
 * Waits for a filled form to close, activating its Submit row if it has one.
 *
 * Committing the last field closes a form whose fields are all there is, and
 * leaves focus on Submit in a form that ends with one. Nothing on screen says
 * which kind is open, so the form is given time to close on its own and only
 * then offered an Enter. That Enter is sent while the form is still showing,
 * so one that closed itself never receives a stray keystroke into whatever
 * replaced it.
 */
/**
 * The key that ends each field, in order.
 *
 * Enter accepts a single-choice widget and advances it; Tab only navigates
 * away without accepting its highlight. Text and checklist edits are applied
 * before navigation, and the final field acceptance submits the form.
 */
export function terminalFormCommitKeys(
  fieldCount: number,
  steps: readonly TerminalFormStep[] = [],
): string[] {
  return Array.from({ length: fieldCount }, (_, index) =>
    index === fieldCount - 1 || steps[index]?.kind === 'select' ? 'Enter' : 'Tab',
  )
}

/** Waits for a filled form to close, reporting whether it ever did. */
export async function submitTerminalForm(
  capture: () => Promise<string>,
  settle: (ms: number) => Promise<void>,
  attempts = 24,
): Promise<boolean> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (!parseTerminalFormPrompt(await capture())) {
      return true
    }
    await settle(150)
  }
  return false
}

export function parseTerminalFormPrompt(pane: string): boolean {
  const rawLines = terminalControlLines(pane)
  const lines = rawLines.map(cleanDialogLine)
  const header = lines.findLastIndex((line) =>
    /^Copilot needs information\.?$/i.test(line),
  )
  if (header < 0) {
    return false
  }
  const footer = lines.findLastIndex(
    (line, index) =>
      index > header &&
      /cancel/i.test(line) &&
      /(?:esc|ctrl\+|enter)/i.test(line),
  )
  if (footer < 0 || hasComposerAfter(rawLines, footer)) {
    return false
  }
  return /enter accept/i.test(lines.slice(header, footer + 1).join(' '))
}

/**
 * Which rows the CLI filled to the edge of its box. Those are the only rows a
 * wrap can run through a token on: a shorter row broke where the text allowed
 * it, so its boundary is the space the question has there.
 */
/**
 * The width of the box the dialog is drawing in, taken from its own rules,
 * and where the text on each row ends. A capture without rules is not a
 * padded terminal read, and reports a width of zero.
 */
function terminalBoxWrap(raw: string[]): { width: number; ends: number[] } {
  const width = Math.max(
    0,
    ...raw
      .map((line) => line.trim())
      .filter((line) => /^[─━]{8,}$/u.test(line))
      .map((line) => line.length),
  )
  return {
    width,
    ends: raw.map((line) => line.replace(/[\s│┃╮╯]+$/u, '').length),
  }
}

function terminalFormQuestionEnd(
  lines: string[],
  header: number,
  question: string,
  wrap: { width: number; ends: number[] },
): number {
  const expected = question.replace(/\s+/gu, ' ').trim()
  if (!expected) {
    return header
  }
  let consumed = 0
  let previous = -1
  for (let index = header + 1; index < lines.length; index += 1) {
    const line = lines[index].replace(/\s+/gu, ' ').trim()
    if (!line) {
      continue
    }
    // Form reads use tmux -J for real soft wraps, but the CLI also wraps
    // inside its own box, where the rows are padded and so never joined.
    let start = consumed
    if (consumed > 0) {
      if (expected[consumed] === ' ') {
        // The question has a space here, so that is what the row break is.
        start = consumed + 1
      } else {
        // The row break falls inside a token. The CLI only breaks one when
        // what follows could not fit on the row it is leaving, so the rest of
        // that token has to be too long for the gap left behind. A shorter
        // continuation would have fitted, which means the break was really a
        // space and these are two identifiers rather than one.
        const rest = line.split(' ')[0].length
        if (wrap.width <= 0 || rest <= wrap.width - wrap.ends[previous]) {
          return -1
        }
      }
    }
    if (!expected.startsWith(line, start)) {
      return -1
    }
    consumed = start + line.length
    previous = index
    if (consumed === expected.length) {
      return index
    }
  }
  return -1
}

/**
 * Where the CLI prints the row of tabs naming every field, or -1 when the form
 * on screen is not the one these fields describe. Knowing a form is open says
 * nothing about which request it belongs to; the tabs are what distinguish one
 * prompt from the next.
 */
/**
 * Whether a tab on screen is the field of that name.
 *
 * The CLI writes the tab holding focus inside brackets, and a name compared
 * with that mark still on it never matches, so the form is not recognised as
 * the one being answered. A title can also contain brackets of its own, so
 * the name as written is tried first and the mark only taken off when that
 * leaves nothing.
 */
function tabNames(tab: string, field: string): boolean {
  return tab === field || tab.replace(/^\[(.*)\]$/, '$1') === field
}

function terminalFormTabsLine(
  lines: string[],
  form: TerminalFormIdentity,
  wrap: { width: number; ends: number[] },
): number {
  if (form.fields.length === 0) {
    return -1
  }
  const header = lines.findLastIndex((line) =>
    /^Copilot needs information\.?$/i.test(line),
  )
  if (header < 0) {
    return -1
  }
  // The CLI prints the request's own question between the header and the tabs.
  // Two requests can share a schema, so the question is what separates them.
  const questionAt = terminalFormQuestionEnd(lines, header, form.question, wrap)
  if (questionAt < 0) {
    return -1
  }
  // The first content after the complete question must be its tabs (or the
  // lone field heading). Searching further could match a title in a value or
  // accept only a prefix of a longer, different question.
  const index = lines.findIndex(
    (line, position) => position > questionAt && line.trim().length > 0,
  )
  return index
}

function terminalFormTabsIndex(
  lines: string[],
  form: TerminalFormIdentity,
  wrap: { width: number; ends: number[] },
): number {
  const index = terminalFormTabsLine(lines, form, wrap)
  if (index < 0) {
    return -1
  }
  return terminalFormTabsMatch(lines[index], form) ? index : -1
}

function terminalFormTabsMatch(line: string, form: TerminalFormIdentity): boolean {
  const tabs = line.split(/\s{2,}/).filter(Boolean)
  if (form.fields.length === 1) {
    return tabs.length === 1 && tabs[0].replace(/:$/, '') === form.fields[0]
  }
  return tabs.length === form.fields.length &&
    tabs.every((tab, slot) => tabNames(tab, form.fields[slot]))
}

function hasTerminalFormQuestionReflowCandidate(
  pane: string,
  form: TerminalFormIdentity,
): boolean {
  if (form.fields.length === 0 || !form.question.trim() || !parseTerminalFormPrompt(pane)) {
    return false
  }
  const lines = terminalControlLines(pane).map(cleanDialogLine)
  const header = lines.findLastIndex((line) => /^Copilot needs information\.?$/i.test(line))
  const tabs = lines.findLastIndex(
    (line, index) => index > header && terminalFormTabsMatch(line, form),
  )
  if (header < 0 || tabs <= header) return false
  // This qualifies read-only reflow, never input. The enlarged pane must still
  // pass the complete identity matcher, including its word-boundary checks.
  return lines.slice(header + 1, tabs).join('').replace(/\s/gu, '') ===
    form.question.replace(/\s/gu, '')
}

function hasClippedTerminalFormTabs(
  pane: string,
  form: TerminalFormIdentity,
): boolean {
  if (form.fields.length < 2) {
    return false
  }
  const raw = terminalControlLines(pane)
  const lines = raw.map(cleanDialogLine)
  const index = terminalFormTabsLine(lines, form, terminalBoxWrap(raw))
  if (index < 0) {
    return false
  }
  const row = lines[index]
  const clippedLeft = /^←\s+/u.test(row)
  const clippedRight = /\s+→$/u.test(row)
  if (!clippedLeft && !clippedRight) {
    return false
  }
  const visible = row
    .replace(/^←\s+/u, '')
    .replace(/\s+→$/u, '')
    .split(/\s{2,}/)
    .filter(Boolean)
  if (visible.length === 0 || visible.length >= form.fields.length) {
    return false
  }
  const starts = clippedLeft
    ? clippedRight
      ? Array.from(
          { length: form.fields.length - visible.length + 1 },
          (_, start) => start,
        )
      : [form.fields.length - visible.length]
    : [0]
  return starts.some((start) =>
    visible.every((tab, slot) => tabNames(tab, form.fields[start + slot])),
  )
}

/**
 * Whether the form on screen is the one these fields describe.
 */
/**
 * Which rows of the checklist on screen are ticked, or undefined when the
 * screen does not show a checklist of that size.
 *
 * The CLI marks a ticked row with a check and an unticked one with a bullet,
 * and the cursor sits to the left of either. What the reader chose in the app
 * says nothing about what the list is showing: an attached terminal can have
 * changed any of it since, and the schema's defaults describe how the list
 * opened rather than how it stands.
 */
export function terminalChecklistState(
  pane: string,
  optionCount: number,
): boolean[] | undefined {
  const marks: boolean[] = []
  for (const raw of pane.split('\n').map(cleanDialogLine)) {
    const marked = /^(?:❯\s*)?([✓✔•·])\s+\S/u.exec(raw)
    if (marked) {
      marks.push(marked[1] === '✓' || marked[1] === '✔')
      continue
    }
    if (marks.length > 0 && marks.length !== optionCount) {
      // A run that does not match the list being answered says the screen is
      // showing something else, so the next run is looked at instead.
      marks.length = 0
    }
  }
  return marks.length === optionCount ? marks : undefined
}

export function terminalFormShowsFields(
  pane: string,
  form: TerminalFormIdentity,
): boolean {
  const raw = terminalControlLines(pane)
  return terminalFormTabsIndex(
    raw.map(cleanDialogLine), form, terminalBoxWrap(raw),
  ) >= 0
}

/**
 * The field the form currently has focused. An attached terminal can move it,
 * and answers are written from the first field onwards, so it has to be read
 * rather than assumed. The CLI repeats the focused field's title below the
 * tabs, followed by a colon when that field is a list.
 */
export function parseTerminalFormActiveField(
  pane: string,
  form: TerminalFormIdentity,
): number | undefined {
  // A repeated title would make the focused field ambiguous, and guessing
  // which one it is would shift every answer, so it is not attempted.
  if (new Set(form.fields).size !== form.fields.length) {
    return undefined
  }
  const raw = terminalControlLines(pane)
  const lines = raw.map(cleanDialogLine)
  const tabs = terminalFormTabsIndex(lines, form, terminalBoxWrap(raw))
  if (tabs < 0) {
    return undefined
  }
  for (let index = tabs + 1; index < lines.length; index += 1) {
    const position = form.fields.indexOf(lines[index].replace(/:$/, ''))
    if (position >= 0) {
      return position
    }
  }
  // A form of one field prints its heading once, and that heading is the row
  // the tabs were read from, so there is nothing below it to find. There is
  // also nowhere else the focus could be.
  return form.fields.length === 1 ? 0 : undefined
}

export function parseTerminalUserInput(
  pane: string,
  reference?: PendingUserInput,
): PendingUserInput | undefined {
  return parseTerminalQuestion(pane, reference)?.request
}

function terminalLabelMatches(visible: string, canonical: string): boolean {
  const expected = canonical.trim()
  let offset = 0
  for (const part of visible.split('\n')) {
    if (offset) while (expected[offset] === ' ') offset += 1
    if (!expected.startsWith(part, offset)) return false
    offset += part.length
  }
  return offset === expected.length
}

function terminalQuestionRequest(
  question: string, rows: (string | undefined)[], reference?: string,
): PendingUserInput | undefined {
  const choices = rows.filter((row): row is string => row !== undefined)
  const visibleChoices = new Set(choices.map((choice) => choice.replace(/[ \t\n\r\f]+/gu, ' ').trim()))
  const allowFreeform = choices.length < rows.length
  if (!question || !rows.length || rows.length - choices.length > 1 || visibleChoices.size !== choices.length) {
    return undefined
  }
  const fingerprint = createHash('sha256')
    .update(JSON.stringify({ question, rows, reference }))
    .digest('hex')
    .slice(0, 24)
  return { requestId: `terminal:${fingerprint}`, question, choices, allowFreeform }
}

const terminalQuestionPlaceholder = /^type your answer(?:[. …]+)?$/iu

function hasTerminalQuestionFrame(pane: string): boolean {
  return terminalQuestionFrame(pane) !== undefined
}

function terminalQuestionFrame(pane: string) {
  const rawLines = pane.split('\n')
  const lines = rawLines.map(cleanDialogLine)
  const questionHeader = lines.findLastIndex((line) => line === 'Question')
  if (questionHeader < 0) {
    return undefined
  }
  const frame = activeBottomFrame(rawLines, questionHeader)
  if (!frame) {
    return undefined
  }
  const activeLines = lines.slice(frame.start, frame.end + 1)
  const activeRaw = rawLines.slice(frame.start, frame.end + 1)
  const activeHeader = activeLines.findIndex((line) => line === 'Question')
  if (activeHeader < 0) {
    return undefined
  }

  const columnAt = (index: number) => activeRaw[index].replace(/^\s*│/u, '').match(/^ */)![0].length
  const margin = columnAt(activeHeader)
  const isFocused = (line: string, index: number) => columnAt(index) === margin && line.startsWith('❯ ')
  const choiceAt = (line: string, index: number) => isFocused(line, index) || columnAt(index) === margin + 2
    ? line.match(/^(?:❯\s*)?(\d+)\.\s+(.+)$/u)
    : undefined
  const firstChoice = activeLines.findIndex((line, index) => index > activeHeader &&
    (choiceAt(line, index) || (isFocused(line, index) && terminalQuestionPlaceholder.test(line.slice(2)))))
  if (firstChoice < 0) return undefined
  const footer = activeLines.findIndex((line, index) => index > firstChoice &&
    columnAt(index) <= margin && /^(?:↑\/↓|enter\b)/iu.test(line))
  if (footer < 0) return undefined
  const hints = activeLines.slice(footer).join(' ')
  if (!/\benter\s+(?:to\s+)?(?:confirm|submit|accept)\b/iu.test(hints)) return undefined
  return { activeLines, activeHeader, footer, hints, margin, columnAt, isFocused, choiceAt }
}

/** The same question, request IDs and choice rows; focus may differ. */
function sameTerminalQuestion(
  read: ReturnType<typeof parseTerminalQuestion>,
  expected: NonNullable<ReturnType<typeof parseTerminalQuestion>>,
): read is NonNullable<ReturnType<typeof parseTerminalQuestion>> {
  const sameRows = (a: (string | undefined)[], b: (string | undefined)[]) =>
    a.length === b.length && a.every((row, index) => row === b[index])
  return read !== undefined &&
    read.request.requestId === expected.request.requestId &&
    read.paneRequest?.requestId === expected.paneRequest?.requestId &&
    read.visibleQuestion === expected.visibleQuestion &&
    sameRows(read.rows, expected.rows) &&
    sameRows(read.paneRows, expected.paneRows)
}

function parseTerminalQuestion(pane: string, reference?: PendingUserInput): {
  request: PendingUserInput
  rows: (string | undefined)[]
  paneRows: (string | undefined)[]
  paneRequest?: PendingUserInput
  visibleQuestion: string
  editable: boolean
  focusedRow?: number
} | undefined {
  const frame = terminalQuestionFrame(pane)
  if (!frame) return undefined
  const { activeLines, activeHeader, footer, hints, margin, columnAt, isFocused, choiceAt } = frame
  const questionLines: string[] = []
  const choiceLabels: string[] = []
  let standaloneEditor = false
  let focusedRow: number | undefined
  for (let index = activeHeader + 1; index < footer; index += 1) {
    const line = activeLines[index]
    if (!line || /^[─━]+$/u.test(line)) {
      continue
    }
    const column = columnAt(index)
    const focused = isFocused(line, index)
    const choice = choiceAt(line, index)
    if (choice) {
      if (Number(choice[1]) !== choiceLabels.length + 1) return undefined
      if (focused) {
        if (focusedRow !== undefined) return undefined
        focusedRow = choiceLabels.length
      }
      choiceLabels.push(choice[2].trim())
      continue
    }
    if (focused && terminalQuestionPlaceholder.test(line.slice(2))) {
      if (focusedRow !== undefined) return undefined
      focusedRow = choiceLabels.length
      choiceLabels.push(line.slice(2))
      standaloneEditor = true
      continue
    }
    if (choiceLabels.length > 0) {
      if (column <= margin + 2) return undefined
      // The pane cannot tell a hard wrap from a word break. Keep both
      // possibilities until they can be checked against the logged label.
      choiceLabels[choiceLabels.length - 1] += `\n${line}`
      continue
    }
    questionLines.push(line)
  }
  const visibleQuestion = questionLines.join('\n')
  let question = visibleQuestion
  const paneRows = choiceLabels.map((label) =>
    terminalQuestionPlaceholder.test(label) || terminalLabelMatches(label.toLowerCase(), 'other (type your answer)') ? undefined : label)
  let rows = paneRows
  let chosenReference: string | undefined
  if (reference && !reference.form && terminalLabelMatches(question, reference.question)) {
    const nativeChoices = reference.allowFreeform ? rows.filter((row) => row !== undefined) : choiceLabels
    if ((!reference.allowFreeform || rows.includes(undefined)) &&
        nativeChoices.length === reference.choices.length &&
        nativeChoices.every((label, index) => terminalLabelMatches(label, reference.choices[index]))) {
      if (nativeChoices.some((label, index) => reference.choices.some((choice, other) =>
        index !== other && terminalLabelMatches(label, choice)))) return undefined
      let next = 0
      rows = (reference.allowFreeform ? rows : choiceLabels).map((label) => label === undefined ? undefined : reference.choices[next++])
      question = reference.question
      chosenReference = reference.requestId
    }
  }
  const paneRequest = terminalQuestionRequest(visibleQuestion, paneRows)
  const request = chosenReference ? terminalQuestionRequest(question, rows, chosenReference) : paneRequest
  if (!request) return undefined
  return {
    request,
    rows,
    paneRows,
    paneRequest,
    visibleQuestion,
    editable: standaloneEditor && /\benter\s+(?:to\s+)?submit\b/iu.test(hints),
    focusedRow,
  }
}

export function parseTerminalPermission(
  pane: string,
): PendingPermission | undefined {
  return readTerminalMcpPermission(pane)?.permission ?? parseNonMcpTerminalPermission(pane)
}

function parseNonMcpTerminalPermission(pane: string): PendingPermission | undefined {
  const sessionInUse = parseTerminalSessionInUse(pane)
  if (sessionInUse) {
    return sessionInUse
  }
  const folderTrust = readTerminalFolderTrust(pane)
  if (folderTrust) {
    return terminalFolderTrustPermission(folderTrust.folderLines.join('\n'))
  }
  const rawLines = terminalControlLines(pane)
  const lines = rawLines.map(cleanDialogLine)
  const commandQuestion = findTerminalWrappedText(
    lines,
    'Do you want to run this command?',
  )
  if (!commandQuestion) {
    return undefined
  }
  const commandFrame = activeBottomFrame(rawLines, commandQuestion.start)
  if (!commandFrame) {
    const footer = lines.findIndex(
      (line, index) =>
        index > commandQuestion.end &&
        /to navigate/i.test(line) &&
        /enter to select/i.test(line) &&
        /esc to cancel/i.test(line),
    )
    if (
      footer < 0 ||
      lines.slice(footer + 1).some((line) => Boolean(line))
    ) {
      return undefined
    }
  }
  const commandLines = commandFrame
    ? lines.slice(commandFrame.start, commandFrame.end + 1)
    : lines
  const framedQuestion = findTerminalWrappedText(
    commandLines,
    'Do you want to run this command?',
  )
  if (!framedQuestion) {
    return undefined
  }
  const questionIndex = framedQuestion.start
  const nonemptyBeforeQuestion = commandLines
    .slice(Math.max(0, questionIndex - 40), questionIndex)
    .flatMap((line, offset) =>
      line ? [{ line, index: Math.max(0, questionIndex - 40) + offset }] : [],
    )
  let title: string | undefined
  let dialogStart = Math.max(0, questionIndex - 40)
  for (let index = 0; index < nonemptyBeforeQuestion.length - 2; index += 1) {
    const first = nonemptyBeforeQuestion[index]
    const second = nonemptyBeforeQuestion[index + 1]
    const third = nonemptyBeforeQuestion[index + 2]
    if (
      first &&
      second &&
      third &&
      /^[─━]+$/u.test(first.line) &&
      !/^[─━]+$/u.test(second.line) &&
      /^[─━]+$/u.test(third.line)
    ) {
      title = second.line
      dialogStart = first.index
    }
  }
  if (!title) {
    return undefined
  }
  const dialog = commandLines.slice(dialogStart)
  const choices = terminalDialogChoices(dialog)
  const hasYes = choices.some(
    (choice) => choice.index === 1 && /^Yes\b/i.test(choice.label),
  )
  const hasNo = choices.some((choice) => /^No\b/i.test(choice.label))
  if (!hasYes || !hasNo) {
    return undefined
  }
  const fingerprint = createHash('sha256')
    .update(
      dialog
        .filter(
          (line) =>
            line &&
            !(
              /to navigate/i.test(line) &&
              /enter to select/i.test(line)
            ),
        )
        .join('\n'),
    )
    .digest('hex')
    .slice(0, 24)
  return {
    requestId: `terminal-permission:${fingerprint}`,
    title,
    kind: 'terminal',
    choiceCount: Math.max(...choices.map((choice) => choice.index)),
    options: [
      { optionId: 'terminal:allow', name: 'Yes', kind: 'allow_once' },
      { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
    ],
  }
}

const MCP_PERMISSION_QUESTION = 'Do you want to use this tool?'
const PERMISSION_MENU_FOOTER = /^↑\/↓\s+(?:to\s+)?navigate\s*·\s*(?:(pgup\/pgdn\s+(?:to\s+)?scroll)\s*·\s*)?enter\s+(?:to\s+)?select\s*·\s*esc\s+(?:to\s+)?cancel$/iu

interface TerminalApprovalSelection {
  permission: PendingPermission
  allow?: number
  selected: number
  keyGuard?: string
  selectedPlainYes: boolean
}

interface TerminalMcpDialog extends TerminalApprovalSelection {
  toolHeading: string[]
  menuTools: Array<{ tool: string[]; server: string[] }>
  argumentRows: string[]
}

function normalizePermissionLabel(text: string): string {
  return text.replace(/\p{Bidi_Control}/gu, '').replace(/\s+/gu, ' ').trim()
}

function terminalPermissionId(identity: readonly unknown[], prefix = 'terminal-permission:'): string {
  const hash = createHash('sha256').update(JSON.stringify(identity)).digest('hex').slice(0, 24)
  return `${prefix}${hash}`
}

function terminalApprovalTitle(title: string): string {
  const text = title.replace(/[\p{Cc}\p{Bidi_Control}]/gu, ' ').replace(/\s+/gu, ' ').trim()
  return text.length > 320 ? `${text.slice(0, 319)}…` : text
}

function matchMcpApproval(dialog: TerminalMcpDialog | undefined, request: TerminalMcpRequest) {
  if (!dialog) return undefined
  let args: unknown
  try {
    // Rejoining a split inside a JSON string would guess what was displayed.
    if (dialog.argumentRows.length) args = JSON.parse(dialog.argumentRows.join('\n'))
  } catch {
    return undefined
  }
  const tool = normalizePermissionLabel(request.toolTitle?.trim() || request.toolName)
  const server = normalizePermissionLabel(request.serverDisplayName?.trim() || request.serverName)
  if (!matchesRenderedFolder(tool, dialog.toolHeading) ||
      !dialog.menuTools.every((choice) =>
        matchesRenderedFolder(tool, choice.tool) && matchesRenderedFolder(server, choice.server)) ||
      !isDeepStrictEqual(request.args, args)) return undefined
  return {
    subject: terminalPermissionId([tool, server, args]),
    dialog: { ...dialog, permission: { ...dialog.permission, title: `Use ${tool} from ${server}` } },
  }
}

function terminalBottomControlRegion(raw: string[]) {
  const top = raw.findLastIndex((line) => /^\s*╭[─━]*╮?\s*$/u.test(line))
  const bottom = raw.findLastIndex((line) => /^\s*╰[─━]*╯?\s*$/u.test(line))
  const closed = bottom >= 0 && bottom === raw.length - 1
  const start = Math.max(top, closed ? -1 : bottom) + 1
  const framed = closed || top > bottom
  return { raw, start, framed, rows: raw.slice(start, closed ? bottom : raw.length) }
}

function isBoxedTerminalControlRegion({ framed, rows }: ReturnType<typeof terminalBottomControlRegion>): boolean {
  return framed || /^\s*[│┃]|[│┃]\s*$/u.test(rows.at(-1) ?? '')
}

function hasTerminalPickerItem(menu: string[]): boolean {
  const sessions = menu.findLastIndex((line) => /^Select a session:?$/iu.test(line))
  const models = menu.findLastIndex((line) => /^Select a model:?$/iu.test(line))
  return menu.some((line) => /^❯\s+\S/u.test(line)) ||
    (sessions >= 0 && menu.slice(sessions + 1).some((line) => /^-\s+\S/u.test(line))) ||
    (models >= 0 && menu.slice(models + 1).some((line) => /^>\s+\S/u.test(line)))
}

function hasDismissibleTerminalOverlay(region: ReturnType<typeof terminalBottomControlRegion>): boolean {
  const { raw, start, rows } = region
  const lines = rows.map((line) => normalizePermissionLabel(stripOuterFrameEdge(line)))
  const close = /^esc\s+(?:to\s+)?(?:close|cancel|back|exit|dismiss)$/iu
  const hint = /^(?:\/ search|↑\/↓\s+(?:to\s+)?navigate|←\/→\s+(?:to\s+)?reasoning effort|tab\s+(?:to\s+)?(?:switch(?: scope)?|next|context(?: window)?)|enter\s+(?:to\s+)?(?:edit|select|confirm|save|apply)|ctrl\+r reset|ctrl\+e editor|pgup\/pgdn\s+(?:to\s+)?scroll|recommended)$/iu
  const boxed = isBoxedTerminalControlRegion(region)
  // Detection hints are enough to block a send, but Escape needs a whole
  // footer after visible picker content, not matching words within the body.
  for (let index = Math.max(0, lines.length - 6); index < lines.length; index += 1) {
    const tail = lines.slice(index)
    if (tail.some((line) => !line)) continue
    // Settings can print the exit key on its own row without a separator.
    if (tail.length > 1 && close.test(tail.at(-1)!) && !tail.at(-2)!.endsWith('·')) {
      tail[tail.length - 1] = `· ${tail.at(-1)}`
    }
    const hints = tail.join(' ').split(/\s*·\s*/u)
    if (hints.length < 2 || hints.filter((part) => close.test(part)).length !== 1 ||
        !hints.every((part) => close.test(part) || hint.test(part))) continue
    const menu = lines.slice(0, index)
    if (!hasTerminalPickerItem(menu)) continue
    if (!boxed || (activeBottomFrame(raw, start + index) &&
      /^(?:Settings|Session history|Select a (?:model|session)):?$/iu.test(menu.find(Boolean) ?? ''))) return true
  }
  return false
}

function hasUnverifiedApprovalControls({ raw, start, rows }: ReturnType<typeof terminalBottomControlRegion>): boolean {
  const lines = rows.map((line) => normalizePermissionLabel(stripOuterFrameEdge(line)))
  const tail = lines.slice(-6).join(' ')
  const navigate = /↑\/↓\s+(?:to\s+)?navigate\b/iu.test(tail)
  const select = /\benter\s+(?:to\s+)?select\b/iu.test(tail)
  const cancel = /\besc\s+(?:to\s+)?cancel\b/iu.test(tail)
  const approvalFooter = [navigate, select, cancel].filter(Boolean).length >= 2
  const choice = lines.findLastIndex((line) => /^(?:❯\s*)?\d+\.\s+(?:Yes\b|No\b)/u.test(line))
  if (choice >= 0 && (approvalFooter || /^\s*│/u.test(rows[choice]) || activeBottomFrame(raw, start + choice))) return true
  if (!approvalFooter || lines.some((line) => /^(?:❯\s*)?\d+\.\s+\S/u.test(line)) ||
      /\besc\s+(?:to\s+)?(?:close|back|exit|dismiss)\b/iu.test(tail)) return false

  // The cancel footer is shared by ordinary pickers. Require a visible picker
  // item and the complete controls before dismissing one, not a footer alone.
  const footer = lines.findLastIndex((line) => /^↑\/↓/u.test(line))
  if (footer < 0 || !navigate || !select || !cancel) return true
  return !hasTerminalPickerItem(lines.slice(0, footer))
}

function nativeApprovalBody(lines: readonly string[]): string[] | undefined {
  const body: string[] = []
  let boxWidth: number | undefined
  const heading = lines.findIndex(Boolean)
  for (const [index, line] of lines.entries()) {
    if (boxWidth !== undefined) {
      if (/^╰─+╯$/u.test(line) && line.length === boxWidth) {
        boxWidth = undefined
      } else if (/^│(?: .* )?│$/u.test(line)) {
        const text = stripOuterFrameEdge(line)
        if (text) body.push(text)
      } else {
        return undefined
      }
    } else if (/^╭─+╮$/u.test(line)) {
      boxWidth = line.length
    } else if (line && !(index === heading + 1 && /^[─━]+$/u.test(line))) {
      body.push(line)
    }
  }
  return boxWidth === undefined ? body : undefined
}

function readNativeApprovalMenu(pane: string) {
  const raw = terminalControlLines(pane)
  const top = raw.map(stripOuterFrameEdge)
  const lines = top.map(normalizePermissionLabel)
  const footer = lines.findLastIndex((line) => /^↑\/↓/u.test(line))
  const frame = activeBottomFrame(raw, footer)
  if (!frame || !PERMISSION_MENU_FOOTER.test(lines.slice(footer, frame.end).filter(Boolean).join(' '))) return undefined
  const start = lines.findIndex((line, index) => index > frame.start && /^(?:❯\s*)?1\.\s+/u.test(line))
  if (start < 0 || start >= footer) return undefined
  const menu = lines.slice(start, footer)
  const choices = terminalDialogChoices(menu)
  const selected = menu.flatMap((line) => {
    const row = /^❯\s*(\d+)\.\s+/u.exec(line)
    return row ? [Number(row[1])] : []
  })
  const reject = /^No(?:, and tell Copilot (?:what to do differently|why\.{3}))? \(Esc(?: to stop)?\)$/u
  const yes = choices.filter(({ label }) => label === 'Yes')
  if (selected.length !== 1 || !choices.some(({ index }) => index === selected[0]) ||
      yes.length > 1 || choices.filter(({ label }) => reject.test(label)).length !== 1 ||
      choices.some(({ index, label }, position) =>
        index !== position + 1 || !(label === 'Yes' || /^Yes,\s/u.test(label) || label === 'No' || reject.test(label)))) {
    return undefined
  }
  const contents = raw.slice(frame.start + 1, start)
  if (contents.some((line) => !/^│(?: .* )?│$/u.test(line.trim()))) return undefined
  const body = nativeApprovalBody(top.slice(frame.start + 1, start))
  if (!body) return undefined
  return {
    body, choices, allow: yes[0]?.index, selected: selected[0],
    selectedPlainYes: yes.length === 1 && selected[0] === yes[0].index &&
      hasPlainPermissionSelection(lines, start - 1, frame.end, yes[0].index),
    pane, raw, frame,
  }
}

const planMenuHeading = /^(?:Plan approval|Approve (?:this )?plan\??|Review (?:this |the )?plan|Do you want to proceed with (?:this |the )?plan\?)$/iu
const terminalPlanLabels = new Map<string, TerminalPlanAction>([
  ['Start interactively', 'interactive'],
  ['Accept plan and continue in interactive execution mode', 'interactive'],
  ['Exit plan only', 'exit_only'],
  ['Start Autopilot', 'autopilot'],
  ['Accept plan and continue in Autopilot execution mode', 'autopilot'],
  ['Start Autopilot with parallel agents', 'autopilot_fleet'],
])

function readTerminalPlanFrame(pane: string) {
  if (!/\b(?:plan approval|approve (?:this )?plan|review (?:this |the )?plan|proceed with (?:this |the )?plan)\b/iu.test(pane) ||
      hasLiveTerminalComposer(pane)) return undefined
  const raw = terminalControlLines(pane)
  const lines = raw.map(stripOuterFrameEdge)
  const start = raw.findLastIndex((line) => /^\s*╭─+╮\s*$/u.test(line))
  const hasSidewalls = (line: string) => /^\s*│.*│\s*$/u.test(line)
  if (start < 0) {
    const first = raw.findIndex((line) => line.trim())
    const heading = lines[first]
    const footer = lines.findLastIndex((line) => /^↑\/↓/u.test(line))
    if (!heading || !planMenuHeading.test(heading) || footer <= first ||
        !/^\s*╰─+╯\s*$/u.test(raw.at(-1) ?? '') || !raw.slice(first, -1).every(hasSidewalls) ||
        !PERMISSION_MENU_FOOTER.test(lines.slice(footer, -1).filter(Boolean).join(' '))) return undefined
    // The remaining dialog identifies the menu but cannot authorize keys.
    return { raw, lines, heading, first, end: raw.length - 1, frame: undefined }
  }
  const heading = lines[start + 1]
  if (!heading || !planMenuHeading.test(heading)) return undefined
  const frame = activeBottomFrame(raw, start + 1)
  if (!frame && !raw.slice(start + 1).every(hasSidewalls)) return undefined
  return { raw, lines, heading, first: start + 1, end: frame?.end ?? raw.length, frame }
}

function readTerminalPlanMenu(pane: string, outline: NonNullable<ReturnType<typeof readTerminalPlanFrame>>) {
  const { raw, lines, frame, heading, first, end } = outline
  const footer = lines.findLastIndex((line, index) => index > first && index < end && (
    /^↑\/↓(?:\s|$)/u.test(line) ||
    (frame && /^↑\/?$/u.test(line) && lines.slice(index + 1, end).every((rest) => !rest))
  ))
  // Without a footer marker or bottom border, the visible rows could omit newer choices.
  if (footer < 0 && !frame) return undefined
  const menuEnd = footer < 0 ? end : footer
  const verifiedFooter = footer >= 0 && PERMISSION_MENU_FOOTER.test(lines.slice(footer, end).filter(Boolean).join(' '))
  const menuStart = lines.findLastIndex((line, index) =>
    index > first && index < menuEnd && /^(?:❯\s*)?1\.\s+/u.test(line))
  if (menuStart < 0) return undefined
  const menu = lines.slice(menuStart, menuEnd)
  const choices = terminalDialogChoices(menu)
  const selected = menu.flatMap((line) => {
    const row = /^❯\s*(\d+)\.\s+/u.exec(line)
    return row ? [Number(row[1])] : []
  })
  const parsedRows = choices.reduce((count, choice) => count + choice.rows.length, 0)
  const completeChoices = choices.every(({ index }, position) => index === position + 1) && parsedRows === menu.filter(Boolean).length
  const exactSelection = selected.length === 1 && choices.some(({ index }) => index === selected[0]) && completeChoices
  const bodyStart = first + (/^[─━]+$/u.test(lines[first + 1] ?? '') ? 2 : 1)
  const bodyRows = raw.slice(bodyStart, menuStart).map((line) => /^│ (.*?)( *)│$/u.exec(line.trim()))
  const content = bodyRows.map((row) => row?.[1])
  const markdown = content.some((line) => line === undefined) ? undefined : content.join('\n').trimEnd()
  return {
    id: terminalPermissionId([heading, content, choices]),
    markdown, freeColumns: bodyRows.map((row) => row ? Math.max(0, row[2].length - 1) : Infinity),
    choices, completeChoices, selected: selected[0],
    guard: frame && frame.start + 1 === first && verifiedFooter && exactSelection
      ? terminalApprovalFrameGuard(pane, raw, frame) : undefined,
  }
}

function matchTerminalPlan(frame: NonNullable<ReturnType<typeof readTerminalPlanMenu>>, request: TerminalPlanRequest) {
  if (!frame.guard || !frame.markdown || frame.markdown !== request.markdown.trimEnd()) return undefined
  return terminalPlanMenuActions(frame, request)
}

function matchesCompletedTerminalPlan(
  frame: NonNullable<ReturnType<typeof readTerminalPlanMenu>>, request: TerminalPlanRequest | undefined,
) {
  if (!request || !frame.markdown || !terminalPlanMenuActions(frame, request)) return false
  // Only completion can use a reflowed match; sending a key requires exact Markdown.
  const markdown = request.markdown.trimEnd()
  let offset = 0
  for (const [index, row] of frame.markdown.split('\n').entries()) {
    if (!markdown.startsWith(row, offset)) return false
    offset += row.length
    const rowEnd = offset
    while (markdown[offset] === ' ') offset += 1
    if (markdown[offset] === '\n') {
      offset += 1
    } else if (offset < markdown.length) {
      const nextToken = /^\S+/u.exec(markdown.slice(offset))?.[0] ?? ''
      const neededColumns = offset - rowEnd + stringWidth(nextToken)
      if (!row || neededColumns <= frame.freeColumns[index]) return false
    }
  }
  return offset === markdown.length
}

function terminalPlanMenuActions(
  frame: NonNullable<ReturnType<typeof readTerminalPlanMenu>>, request: TerminalPlanRequest,
) {
  if (!frame.completeChoices) return undefined
  const actions: TerminalPlanAction[] = []
  const labels: NonNullable<PlanApproval['nativeLabels']> = {}
  for (const { label } of frame.choices) {
    const action = terminalPlanLabels.get(label)
    if (!action || labels[action] || !request.actions.includes(action)) return undefined
    labels[action] = label
    actions.push(action)
  }
  if (actions.length !== request.actions.length) return undefined
  return { actions, labels }
}

function terminalPlanCard(
  requestId: string, markdown: string, actions: TerminalPlanAction[],
  nativeLabels: PlanApproval['nativeLabels'], terminalState?: PlanApproval['terminalState'],
): PendingUserInput {
  return {
    requestId, question: 'Plan approval', choices: [], allowFreeform: false,
    planApproval: { provider: 'copilot', backend: 'terminal', markdown, actions, nativeLabels, terminalState },
  }
}

function matchNativeApproval(menu: ReturnType<typeof readNativeApprovalMenu>, request: TerminalNativeApproval) {
  if (!menu) return undefined
  const presentation = terminalApprovalPresentation(request)
  if (!presentation?.rows || !isDeepStrictEqual(presentation.rows, menu.body)) return undefined
  const title = terminalApprovalTitle(presentation.title)
  const dialog: TerminalApprovalSelection = {
    allow: menu.allow, selected: menu.selected, selectedPlainYes: menu.selectedPlainYes,
    keyGuard: title === presentation.title ? terminalApprovalFrameGuard(menu.pane, menu.raw, menu.frame) : undefined,
    permission: {
      requestId: terminalPermissionId([menu.body, menu.choices]),
      kind: presentation.kind, title,
      choiceCount: menu.choices.length,
      options: [
        ...(menu.allow === undefined ? [] : [{ optionId: 'terminal:allow', name: 'Allow once', kind: 'allow_once' }]),
        { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
      ],
    },
  }
  return { dialog, subject: terminalPermissionId([presentation.kind, presentation.rows]) }
}

function terminalMcpPermissionFrame(pane: string) {
  const raw = terminalControlLines(pane)
  const lines = raw.map((line) => normalizePermissionLabel(cleanDialogLine(line)))
  const question = findTerminalWrappedText(lines, MCP_PERMISSION_QUESTION)
  if (!question) return undefined
  const frame = activeBottomFrame(raw, question.start)
  if (!frame || findTerminalWrappedText(lines.slice(frame.start, frame.end), 'Do you want to run this command?')) return undefined
  return { raw, lines, frame, question }
}

function readTerminalMcpPermission(pane: string): TerminalMcpDialog | undefined {
  const active = terminalMcpPermissionFrame(pane)
  if (!active) return undefined
  const { raw, lines, frame, question } = active
  const header = lines.slice(frame.start + 1, question.start)
  const divider = header.findIndex((line) => /^[─━]+$/u.test(line))
  if (divider < 1) return undefined
  const toolHeading = header.slice(0, divider).filter(Boolean)
  if (!toolHeading.length) return undefined
  const argumentBox = raw.slice(frame.start + divider + 2, question.start)
    .map(stripOuterFrameEdge).filter(Boolean)
  if (!/^╭─+╮$/u.test(argumentBox[0] ?? '') || !/^╰─+╯$/u.test(argumentBox.at(-1) ?? '')) return undefined
  const argumentRows = argumentBox.slice(1, -1).map(stripOuterFrameEdge)
  const control = lines.slice(question.end + 1, frame.end)
  const footer = control.findLastIndex((line) => /^↑\/↓/u.test(line))
  if (footer < 0 || !PERMISSION_MENU_FOOTER.test(control.slice(footer).filter(Boolean).join(' '))) return undefined
  const menu = control.slice(0, footer)
  const choices = terminalDialogChoices(menu)
  const selectedRows = menu.flatMap((line) => {
    const marker = /^❯\s*(\d+)\.\s+/u.exec(line)
    return marker ? [Number(marker[1])] : []
  })
  const yes = choices.filter(({ label }) => label === 'Yes')
  const reject = /^No, and tell Copilot what to do differently \(Esc(?: to stop)?\)$/u
  if (
    yes.length !== 1 || selectedRows.length !== 1 ||
    !choices.some(({ index }) => index === selectedRows[0]) ||
    choices.some(({ index, label }, position) =>
      index !== position + 1 || !(label === 'Yes' || label.startsWith('Yes, and ') || reject.test(label))) ||
    choices.filter(({ label }) => reject.test(label)).length !== 1
  ) return undefined
  const menuTools = choices.flatMap(({ label, rows }) => {
    if (!/^Yes, and (?:don't ask again for|approve) tool "/u.test(label)) return []
    const match = /"([^"]+)"\s+from\s+(?:server\s+)?"([^"]+)"/u.exec(rows.join('\n'))
    return match ? [{ tool: match[1].split('\n').filter(Boolean), server: match[2].split('\n').filter(Boolean) }] : []
  })
  const server = menuTools[0]?.server.join(' ')
  if (!server) return undefined
  const allow = yes[0].index
  const selected = selectedRows[0]
  const keyGuard = terminalApprovalFrameGuard(pane, raw, frame)
  return {
    toolHeading, menuTools, argumentRows, allow, selected,
    keyGuard,
    selectedPlainYes: selected === allow && hasPlainPermissionSelection(lines, question.end, frame.end, allow),
    permission: {
      requestId: terminalPermissionId(['mcp', toolHeading, argumentRows, choices]),
      kind: 'mcp',
      title: `Use ${toolHeading.join(' ')} from ${server}`,
      choiceCount: choices.length,
      options: [
        { optionId: 'terminal:allow', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
      ],
    },
  }
}

function terminalApprovalFrameGuard(
  pane: string,
  raw: string[],
  frame: { start: number; end: number },
): string | undefined {
  // The final newline terminates capture output; earlier newlines can be
  // actual empty rows. tmux's search format returns a one-based visible row.
  const screen = pane.replace(/\n$/u, '').split('\n').map((row) => row.replace(/[ \t\r\v\f]+$/u, ''))
  const offset = screen.findLastIndex((row) => Boolean(row.trim())) + 1 - raw.length
  const start = offset + frame.start
  const end = offset + frame.end
  if (start < 0 || end >= screen.length) return undefined
  const rows = new Set(screen.slice(0, start))
  const guards = [`#{==:#{pane_height},${screen.length}}`]
  for (let index = start; index < screen.length; index += 1) {
    const row = screen[index]
    // tmux's search returns only the first matching visible row. A duplicate
    // row, including a blank interior or tail row, is not a position witness.
    if (rows.has(row) || /[\x00-\x1f\x7f]/u.test(row)) return undefined
    rows.add(row)
    const pattern = row.replace(/[\\.^$|?*+()[\]{}]/gu, '\\$&').replace(/[#},]/gu, '#$&')
    guards.push(`#{==:#{C/r:^${pattern}$},${index + 1}}`)
  }
  if (guards.length < 2 || guards.length > 81) return undefined
  // Keep nested format expansion shallow even in large panes.
  const combine = (parts: string[]): string => {
    if (parts.length === 1) return parts[0]
    const middle = Math.floor(parts.length / 2)
    return `#{&&:${combine(parts.slice(0, middle))},${combine(parts.slice(middle))}}`
  }
  return combine(guards)
}

function hasPlainPermissionSelection(lines: string[], questionEnd: number, frameEnd: number, allow: number): boolean {
  const row = lines.findIndex((line, index) => index > questionEnd && index < frameEnd && line === `❯ ${allow}. Yes`)
  return row >= 0 && /^(?:\d+[.]\s+|↑\/↓)/u.test(lines[row + 1] ?? '')
}

function hasTerminalCommandPermissionQuestion(pane: string): boolean {
  const rawLines = pane.split('\n')
  const lines = rawLines.map(cleanDialogLine)
  const question = findTerminalWrappedText(
    lines,
    'Do you want to run this command?',
  )
  return Boolean(question && activeBottomFrame(rawLines, question.start))
}

function terminalDialogChoices(
  lines: string[],
): Array<{ index: number; label: string; rows: string[] }> {
  const choices: Array<{ index: number; label: string; rows: string[] }> = []
  let current: (typeof choices)[number] | undefined
  for (const line of lines) {
    const choice = line.match(/^(?:❯\s*)?(\d+)\.\s+(.+)$/u)
    if (choice) {
      current = {
        index: Number.parseInt(choice[1], 10),
        label: choice[2].trim(),
        rows: [choice[2].trim()],
      }
      choices.push(current)
      continue
    }
    if (!current || !line) {
      continue
    }
    if (
      /(?:navigate|select|confirm|cancel|decline|toggle)/i.test(line) &&
      /(?:enter|esc|↑|↓|←|→|tab|ctrl)/i.test(line)
    ) {
      break
    }
    current.label = `${current.label} ${line}`.replace(/\s+/gu, ' ').trim()
    current.rows.push(line)
  }
  return choices
}

function findTerminalWrappedText(
  lines: string[],
  expected: string,
): { start: number; end: number } | undefined {
  const normalizedExpected = expected.replace(/\s+/gu, ' ').trim()
  let found: { start: number; end: number } | undefined
  for (let start = 0; start < lines.length; start += 1) {
    if (!lines[start]) {
      continue
    }
    for (
      let end = start;
      end < Math.min(lines.length, start + 5);
      end += 1
    ) {
      const candidate = lines
        .slice(start, end + 1)
        .join(' ')
        .replace(/\s+/gu, ' ')
        .trim()
      if (candidate === normalizedExpected) {
        found = { start, end }
      }
      if (candidate.length > normalizedExpected.length) {
        break
      }
    }
  }
  return found
}

function parseTerminalSessionInUse(pane: string): PendingPermission | undefined {
  if (hasTerminalCommandPermissionQuestion(pane)) return undefined
  const rawLines = terminalControlLines(pane)
  const lines = rawLines.map(cleanDialogLine)
  const header = lines.findLastIndex((line) => line === 'Session in use')
  if (header < 0) {
    return undefined
  }
  const frame = activeBottomFrame(rawLines, header)
  if (!frame && lines.slice(0, header).some((line) => !isTerminalChrome(line))) {
    return undefined
  }
  const dialog = lines.slice(header + 1, frame ? frame.end + 1 : undefined)
  const footer = dialog.findIndex((line) => /^↑\/↓/u.test(line))
  const footerText = dialog.slice(footer).filter(
    (line) => line && !/^[\u2500-\u257f\u2580-\u259f\s]+$/u.test(line),
  ).join(' ').replace(/\s+/gu, ' ').trim()
  if (
    footer < 0 ||
    !/^↑\/↓\s+(?:to\s+)?navigate\s*·\s*enter\s+(?:to\s+)?select\s*·\s*esc\s+(?:to\s+)?cancel$/iu.test(footerText) ||
    !dialog.some((line) => /^[>❯]\s*(?:1\.\s+Resume anyway|2\.\s+Go back)/i.test(line))
  ) {
    return undefined
  }
  const choices = dialog.flatMap((line) => {
    const choice = /^(?:❯\s*)?(\d+)\.\s+(.+)$/u.exec(line)
    return choice ? [{ index: Number(choice[1]), label: choice[2] }] : []
  })
  if (
    (!frame && !/in use by another CLI or application/.test(dialog.join(' '))) ||
    choices.length !== 2 ||
    choices[0].index !== 1 || choices[0].label !== 'Resume anyway' ||
    choices[1].index !== 2 || choices[1].label !== 'Go back (Esc)'
  ) {
    return undefined
  }
  // Relative activity times and the highlighted row can change while the
  // reader decides. The session-scoped action and option order stay the same.
  const fingerprint = createHash('sha256')
    .update(JSON.stringify({ kind: 'session-in-use', choices }))
    .digest('hex')
    .slice(0, 24)
  return {
    requestId: `terminal-permission:${fingerprint}`,
    title: 'Session in use. Resuming here may conflict with another CLI or application.',
    kind: 'terminal',
    choiceCount: 2,
    options: [
      { optionId: 'terminal:allow', name: 'Resume anyway', kind: 'allow_once' },
      { optionId: 'terminal:stop', name: 'Go back', kind: 'reject_once' },
    ],
  }
}

function hasPassiveTerminalSessionInUseWarning(pane: string): boolean {
  const lines = pane.split('\n')
  while (lines.length > 0 && !lines[lines.length - 1].trim()) {
    lines.pop()
  }
  const composer = terminalComposerFrame(
    lines,
    false,
    composerFocusWitnessed(pane),
  )
  if (!composer) return false
  const controls = lines.slice(composer.bottom + 1).map(cleanDialogLine)
  return Boolean(
    findTerminalWrappedText(
      controls,
      'IDE auto-connect skipped: session is already in use by another client',
    ) ||
      findTerminalWrappedText(
        controls,
        'This session may already be in use by another CLI or application.',
      ),
  )
}

const FOLDER_TRUST_HEADING = /^(?:confirm\s+)?(?:folder trust|trust (?:this|the) folder)\??$/iu
const FOLDER_TRUST_CHOICES = ['Yes', 'Yes, and remember this folder for future sessions', 'No (Esc)']

export function isTerminalFolderTrustPermission(permission: PendingPermission): boolean {
  return permission.kind === 'terminal' && permission.choiceCount === 3 &&
    permission.options[1]?.optionId === 'terminal:trust-always'
}

function readTerminalFolderTrust(pane: string): { folderLines: string[]; selected: number } | undefined {
  const rawLines = terminalControlLines(pane)
  const cleaned = rawLines.map(cleanDialogLine)
  const footer = cleaned.findLastIndex((line) => /^↑\/↓/u.test(line))
  const frame = activeBottomFrame(rawLines, footer)
  if (!frame) {
    return undefined
  }
  const lines = cleaned.slice(frame.start + 1, frame.end)
  if (!FOLDER_TRUST_HEADING.test(lines.find(Boolean) ?? '')) {
    return undefined
  }
  // A command may quote the entire trust dialog, even across wrapped lines.
  // Never treat that command's confirmation as permission to trust a folder.
  if (findTerminalWrappedText(lines, 'Do you want to run this command?')) {
    return undefined
  }
  const menuEnd = footer - frame.start - 1
  const folderStart = lines.findIndex((line) => /^(?:\/|[a-z]:[\\/]|\\\\)/i.test(line))
  const folderEnd = lines.findIndex((line, index) => index > folderStart && /^[─━]+$/u.test(line))
  if (folderStart < 0 || folderEnd < 0 || folderEnd >= menuEnd) return undefined
  const firstChoice = lines.findIndex((line, index) => index > folderEnd && /^(?:❯\s*)?\d+\.\s/u.test(line))
  if (firstChoice < 0 || firstChoice >= menuEnd) return undefined
  const dialog = lines.slice(firstChoice, menuEnd)
  const choices = terminalDialogChoices(dialog)
  const selection = dialog.filter((line) => /^❯\s*\d+\.\s/u.test(line))
  const selected = Number(/^❯\s*(\d+)\./u.exec(selection[0] || '')?.[1])
  const instructions = lines.slice(menuEnd).join(' ').replace(/\s+/gu, ' ').trim()
  const footerMatch = PERMISSION_MENU_FOOTER.exec(instructions)
  if (
    !footerMatch || selection.length !== 1 ||
    choices.length > FOLDER_TRUST_CHOICES.length ||
    choices.some((choice, index) => choice.index !== index + 1 || choice.label !== FOLDER_TRUST_CHOICES[index]) ||
    (choices.length < FOLDER_TRUST_CHOICES.length && !footerMatch[1]) ||
    !choices.some((choice) => choice.index === selected)
  ) {
    return undefined
  }
  return { folderLines: lines.slice(folderStart, folderEnd), selected }
}

function matchesRenderedFolder(folder: string, rows: string[]): boolean {
  let at = 0
  for (const row of rows) {
    while (folder[at] === ' ') at += 1
    if (!row || !folder.startsWith(row, at)) return false
    at += row.length
  }
  return at === folder.length
}

function terminalFolderTrustPermission(folder: string): PendingPermission {
  const fingerprint = createHash('sha256')
    .update(JSON.stringify({ kind: 'folder-trust', folder }))
    .digest('hex')
    .slice(0, 24)
  return {
    requestId: `terminal-permission:${fingerprint}`,
    title: `Trust folder for this session: ${folder}`,
    kind: 'terminal',
    choiceCount: 3,
    options: [
      { optionId: 'terminal:allow', name: 'Trust for this session', kind: 'allow_once' },
      { optionId: 'terminal:trust-always', name: 'Always trust this folder', kind: 'allow_always' },
      { optionId: 'terminal:stop', name: "Don't trust", kind: 'reject_once' },
    ],
  }
}

async function listTmuxSessions(socket?: string): Promise<TmuxSessionInfo[]> {
  try {
    const output = (
      await execTmux([
        'list-sessions',
        '-F',
        '#{session_name}\t#{session_attached}\t#{session_created}',
      ], { socket })
    ).stdout
    return output
      .trim()
      .split('\n')
      .flatMap((line) => {
        const [name, attached, createdAt] = line.split('\t', 3)
        return name
          ? [
              {
                name,
                attached: Number.parseInt(attached, 10) || 0,
                createdAt: Number.parseInt(createdAt, 10) || 0,
              },
            ]
          : []
      })
  } catch (error) {
    if (tmuxNotInstalled(error) || (await noServerOnTmuxSocket(error, socket))) {
      return []
    }
    throw error
  }
}

function safeWindowName(title: string): string {
  const sanitized = [...path.basename(title)]
    .filter((character) => {
      const code = character.charCodeAt(0)
      return code >= 32 && code !== 127
    })
    .join('')
    .trim()
  return (sanitized || 'copilot').slice(0, 80)
}

/** Runs `command` in a respawned pane once every process in `replaced` has exited. */
function afterExit(replaced: number[], command: string[]): string[] {
  return [
    '/bin/sh',
    '-c',
    `i=0; while [ "$i" -lt ${RELAUNCH_EXIT_POLLS} ]; do alive=; for pid in $1; do kill -0 "$pid" 2>/dev/null && alive=1; done; [ -z "$alive" ] && break; i=$((i + 1)); sleep ${RELAUNCH_EXIT_POLL_SECONDS}; done; shift; exec "$@"`,
    RELAUNCH_LABEL,
    [...new Set(replaced)].join(' '),
    ...command,
  ]
}

/** Whether `pid` is still the wait or scope in front of a relaunched command. */
async function awaitingRelaunch(pid: number): Promise<boolean> {
  try {
    const command = await processCommand(pid)
    return command[3] === RELAUNCH_LABEL || isSessionScopeLauncher(command)
  } catch {
    return true
  }
}

async function processCommand(pid: number): Promise<string[]> {
  const command = (await readFile(`/proc/${pid}/cmdline`, 'utf8'))
    .split('\0')
    .filter(Boolean)
  if (command.length === 0) {
    throw new Error(`Unable to read command line for Copilot PID ${pid}`)
  }
  return command
}

async function copilotCommand(
  pid: number,
  sessionId: string,
  runtime?: RelaunchRuntime,
): Promise<string[]> {
  return relaunchArguments(await processCommand(pid), sessionId, runtime)
}

/** A configured runtime replaces every runtime flag, an effort or mode it leaves out included. */
function configuredRuntime(input: ConfigureRuntimeInput): RelaunchRuntime {
  return { ...input, reasoningEffort: input.reasoningEffort ?? null, mode: input.mode ?? null }
}

/**
 * The command line a relaunch runs: `original` on `sessionId`, with each
 * runtime flag replaced where `runtime` names its field and kept where it
 * doesn't. A field given as `null` is known to be empty, and its flag goes.
 */
export function relaunchArguments(
  original: readonly string[],
  sessionId: string,
  runtime?: RelaunchRuntime,
): string[] {
  const result = [original[0]]
  const fieldFlags: Record<keyof RelaunchRuntime, readonly string[]> = {
    model: ['--model'],
    reasoningEffort: ['--effort', '--reasoning-effort'],
    contextTier: ['--context'],
    mode: ['--mode'],
  }
  const replaced = new Set(
    (Object.keys(fieldFlags) as Array<keyof RelaunchRuntime>)
      .filter((field) => runtime?.[field] !== undefined)
      .flatMap((field) => fieldFlags[field]),
  )
  for (let index = 1; index < original.length; index += 1) {
    const argument = original[index]
    const option = argument.split('=', 1)[0]
    if (
      option === '--session-id' ||
      option === '--resume' ||
      option === '-r' ||
      option === '--continue'
    ) {
      if (
        !argument.includes('=') &&
        (option === '--session-id' ||
          ((option === '--resume' || option === '-r') &&
            original[index + 1] &&
            !original[index + 1].startsWith('-')))
      ) {
        index += 1
      }
      continue
    }
    if (replaced.has(option)) {
      if (!argument.includes('=')) index += 1
      continue
    }
    // A named mode replaces the valueless mode flags too.
    if (runtime?.mode !== undefined && (option === '--plan' || option === '--autopilot')) continue
    result.push(argument)
  }
  result.push('--session-id', sessionId)
  if (runtime?.model) result.push('--model', runtime.model)
  if (runtime?.contextTier) result.push('--context', runtime.contextTier)
  if (runtime?.reasoningEffort) result.push('--effort', runtime.reasoningEffort)
  if (runtime?.mode) result.push('--mode', runtime.mode)
  return result
}

/**
 * Whether a pane is already showing text that was pasted into it.
 *
 * A pane wraps a long line at whatever column it ends on, and the break can
 * fall inside a word. The composer also adds a border to each wrapped line.
 * Strip those line edges and whitespace before comparing the visible text.
 */
export function paneEvidenceCount(
  pane: string,
  expected: string,
  pasted = expected,
): number {
  const compact = (value: string) => value.replace(/\s+/g, '')
  const wanted = compact(expected)
  if (!wanted) {
    return 0
  }
  let found = 0
  let index = 0
  const rendered = compact(
    pane.split('\n').map(cleanDialogLine).join(''),
  )
  const haystack = withoutPlaceholders(rendered, pasted)
  for (;;) {
    const at = haystack.indexOf(wanted, index)
    if (at < 0) {
      break
    }
    found += 1
    index = at + wanted.length
  }
  // Copilot collapses a large paste into a placeholder instead of echoing it,
  // so one is evidence only for a send big enough to have produced one.
  // Counting them for every send let an attached user's own paste stand in for
  // this one, and Enter would then submit whatever they had written.
  //
  // Measured against the whole send rather than the line being matched. Only
  // the final line is looked for on the pane, and a long multi-line paste can
  // end in a short one: judged by that line alone, the placeholder it really
  // did produce went unrecognised and the paste was left behind to be sent
  // twice.
  return found + qualifyingPasteCount(rendered, pasted)
}

/**
 * Whether a pane has gained the text that was just pasted into it.
 *
 * The same message can be sent twice, and the pane keeps the scrollback of
 * everything before it, so its mere presence proves nothing. Only one more
 * occurrence than the pane already had does.
 */
export function paneShowsText(
  pane: string,
  expected: string,
  before = 0,
  pasted = expected,
): boolean {
  if (!expected.replace(/\s+/g, '')) {
    return true
  }
  return paneEvidenceCount(pane, expected, pasted) > before
}

/**
 * Waits for pasted text to reach the pane, reporting whether it ever did.
 * A caller that pressed Enter without knowing would submit whatever the
 * prompt happened to hold, and report a message as delivered that the
 * terminal never received.
 */

/**
 * Whether the composer is holding anything of its own.
 *
 * Ctrl+U takes the whole composer, so it may only be used once the composer is
 * known to have been empty before the paste. Anything unreadable counts as
 * holding text: leaving a paste behind is recoverable, and typing over
 * someone's unsent message is not.
 */
/**
 * What the CLI writes into an empty composer.
 *
 * Only these exact forms count as empty. Anything else is someone's message.
 */
const COMPOSER_PLACEHOLDERS = [
  /^Message agent on .+(?:\u2026|\.\.\.)$/iu,
  /^Type a message(?:\u2026|\.\.\.)$/iu,
  // What the CLI writes into an empty composer instead of a placeholder: a
  // reminder of what the prefixes do. Read as somebody's message, it stopped
  // a paste ever being taken back.
  /^Type @ to mention files, # for issues\/PRs, \/ for commands$/iu,
]

/**
 * Whether the composer is holding anything other than the paste being taken
 * back.
 *
 * Ctrl+U takes the whole composer, so the only safe moment to use it is when
 * nothing has arrived beside the text it is meant to remove.
 */
export function composerHoldsOtherText(
  paneBefore: string,
  paneAfter: string,
  pasted: string,
): boolean {
  if (!composerHoldsText(paneAfter)) {
    return false
  }
  // Compared the way the evidence count compares: the composer wraps inside
  // words, so `deployment-orches` / `tration-controller` is one line rendered
  // as two, and a line-by-line comparison never finds what was pasted.
  const compact = (value: string) => value.replace(/\s+/gu, '')
  const after = composerText(paneAfter)
  if (after === undefined) {
    // The same rule as before the paste: a composer that cannot be read is
    // treated as holding somebody's message, because Ctrl+U takes all of it.
    return true
  }
  const before = compact(composerText(paneBefore) || '')
  let remainder = compact(after)
  // A paste too large to echo is shown as `[Pasted text #3]` rather than its
  // own text, so removing the lines that were sent leaves the placeholder
  // behind and reads as somebody else's writing.
  //
  // Exactly one placeholder is discounted, and only if exactly one appeared.
  // Someone pasting at the terminal during the wait adds one too, and there
  // is no way to tell which is which, so nothing is taken back in that case.
  // A placeholder is this paste's only if the paste is large enough to have
  // produced one. A short send that never landed, beside a terminal user's own
  // large paste, was being credited with their placeholder and taking it away.
  // The raw payload, not the compacted rendering. The CLI decides by what it
  // received, and compaction removes every space and newline: hundreds of
  // one-character lines are a large paste that measures small once joined, and
  // the placeholder it produced was then refused as evidence.
  const couldHavePlaceholder = pasteCouldCollapse(pasted)
  if (
    couldHavePlaceholder &&
    pastedPlaceholderCount(remainder, pasted) - pastedPlaceholderCount(before, pasted) === 1 &&
    qualifyingPasteCount(remainder, pasted) - qualifyingPasteCount(before, pasted) === 1
  ) {
    remainder = remainder.replace(drawnPlaceholders(remainder, pasted)[0][0], ' ')
  }
  // Likewise for the text itself, and at most once per line. This paste put
  // each line there once, so a second copy is somebody else typing the same
  // thing and is not this paste's to take away.
  for (const line of pasted.split('\n').map((entry) => compact(entry))) {
    if (!line) {
      continue
    }
    if (occurrences(remainder, line) > occurrences(before, line)) {
      remainder = remainder.replace(line, ' ')
    }
  }
  // Only the prompt marker and the placeholder are discounted here. Stray
  // punctuation is somebody's writing: a composer holding nothing but `...`
  // is still holding something, and Ctrl+U would take it.
  // Only the composer's own leading marker is dropped. Removing every one of
  // these characters read a quote marker somebody typed as nothing at all.
  return remainder.replace(/^[>\u276f]/u, '').replace(/\s/gu, '').length > 0
}

// Matched against composer text with its whitespace removed, because the
// composer wraps inside words and the placeholder is no exception.
// Legacy CLIs collapse long text; the current CLI also collapses more than ten
// logical lines, even when those lines contain only a few characters.
const PASTE_ECHO_LIMIT = 800
const PASTE_LINE_LIMIT = 10

// The legacy form names its line count as `+L lines`, the current one as
// `- L lines`; both count every line of the paste.
const PASTED_PLACEHOLDER = /\[(?:Pastedtext(?:#\d+)?(?:\+(\d+)lines?)?[^\]]*|Paste#\d+-(\d+)lines?)\]/u
const PASTED_PLACEHOLDERS = new RegExp(PASTED_PLACEHOLDER.source, 'gu')

/**
 * The placeholders drawn in compacted `text` that the CLI can have put there:
 * one the pasted text itself contains is that text, quoted, not a collapse,
 * unless it is all the text holds, which only a collapse can show.
 */
function drawnPlaceholders(text: string, pasted: string): RegExpExecArray[] {
  const own = pasted.replace(/\s+/gu, '')
  const all = [...text.matchAll(PASTED_PLACEHOLDERS)]
  const lone = all.length === 1 && text.replace(/^[>\u276f]/u, '') === all[0][0]
  return all.filter((match) => lone || !own.includes(match[0]))
}

/** Compacted `text` without the placeholders `drawnPlaceholders` counts. */
function withoutPlaceholders(text: string, pasted: string): string {
  const drawn = new Set(drawnPlaceholders(text, pasted).map((match) => match[0]))
  return text.replace(PASTED_PLACEHOLDERS, (placeholder) => drawn.has(placeholder) ? '' : placeholder)
}

function pasteCouldCollapse(pasted: string): boolean {
  return pasted.length > PASTE_ECHO_LIMIT ||
    pasted.trimEnd().split('\n').length > PASTE_LINE_LIMIT
}

function qualifyingPasteCount(text: string, pasted: string): number {
  return drawnPlaceholders(text, pasted).filter((match) => markerCountsPaste(match, pasted)).length
}

/** Whether this collapse marker, its line count included, can be `pasted`'s. */
function markerCountsPaste(match: RegExpExecArray, pasted: string): boolean {
  if (!pasteCouldCollapse(pasted)) {
    return false
  }
  const lineCounts = new Set([
    pasted.split('\n').length,
    pasted.trimEnd().split('\n').length,
    pasted.trim().split('\n').length,
  ])
  return match[2] !== undefined
    ? lineCounts.has(Number(match[2]))
    : pasted.length > PASTE_ECHO_LIMIT && (match[1] === undefined || lineCounts.has(Number(match[1])))
}

function occurrences(text: string, needle: string): number {
  if (!needle) {
    return 0
  }
  return text.split(needle).length - 1
}

function pastedPlaceholderCount(text: string, pasted: string): number {
  return drawnPlaceholders(text, pasted).length
}

/** The composer's text, and whether it opened with the prompt's own marker. */
function readComposer(pane: string): { marker: boolean; body: string } | undefined {
  const lines = pane.split('\n').map((line) => line.trimEnd())
  const frame = terminalComposerFrame(lines, false, composerFocusWitnessed(pane))
  if (!frame) return undefined
  const text = composerFrameText(lines, frame)
  const marker = frame.marker ?? frame.promptMarker
  return marker && text.startsWith(marker)
    ? { marker: true, body: text.slice(marker.length) }
    : { marker: false, body: text }
}

/** The composer's contents, or nothing when the pane cannot be read. */
function composerText(pane: string): string | undefined {
  const read = readComposer(pane)
  if (!read) return undefined
  // An unfamiliar marker is read as the familiar one, so the checks below
  // still tell the prompt's own marker from somebody's writing.
  return read.marker ? `\u276f${read.body}` : read.body
}

export function composerHoldsText(pane: string): boolean {
  const text = composerText(pane)
  if (text === undefined) {
    return true
  }
  if (!text) {
    return false
  }
  // An empty composer still draws its prompt marker and the placeholder the
  // CLI writes into it. Matched exactly: treating anything that opens with
  // "Message" as empty reads a real message about to be sent -- "Message the
  // team about the deploy" -- as nothing at all, and Ctrl+U then takes it.
  const bare = text.replace(/^[>\u276f]\s*/u, '').trim()
  if (!bare) {
    return false
  }
  return !COMPOSER_PLACEHOLDERS.some((pattern) => pattern.test(bare))
}

async function capturePane(target: string, timeout?: number): Promise<string> {
  return captureTerminal(target, 30, timeout)
}

/**
 * Captures a pane with `history` lines of scrollback, and in the same tmux
 * command reads the cursor and the visible screen, so whether the prompt had
 * the keyboard is known for exactly this frame (see `composerFocusedPanes`).
 */
async function captureTerminal(
  target: string,
  history: number,
  timeout?: number,
): Promise<string> {
  const marker = `agentic-remote-cursor-${randomUUID()}`
  const { stdout } = await execTmux([
    'capture-pane', '-J', '-p', '-t', target, '-S', `-${history}`,
    ';', 'display-message', '-p', '-t', target, `${marker} #{cursor_flag} #{cursor_y}`,
    ';', 'capture-pane', '-p', '-t', target,
  ], { timeout })
  const at = stdout.lastIndexOf(`${marker} `)
  if (at < 0) return stdout
  const pane = stdout.slice(0, at)
  const rest = stdout.slice(at)
  const end = rest.indexOf('\n')
  const [, flag, row] = (end < 0 ? rest : rest.slice(0, end)).split(' ')
  const visible = end < 0 ? [] : rest.slice(end + 1).replace(/\n$/u, '').split('\n')
  if (terminalComposerFrame(pane.split('\n')) !== undefined) return pane
  if (composerHasFocus(visible, flag === '1', Number(row))) {
    rememberComposerFocus(pane)
    reportUnrecognisedComposerParts(visible)
  } else {
    composerFocusedPanes.delete(pane)
  }
  return pane
}

/**
 * The line a paste's confirmation waits for: its last that draws anything.
 * One of only escape codes, such as a trailing `ESC[0m`, never shows.
 */
export function confirmationLine(content: string): string {
  return content.split('\n').findLast((line) => drawnText(line) !== '') ?? content
}

/**
 * Whether the composer has taken this paste, judged by what changed in it.
 *
 * Counting occurrences across the whole pane credits chrome the CLI was
 * already drawing. The empty-composer hint names files and commands, so a
 * prompt sharing a word with it was found before it had arrived -- and
 * replacing that hint with the paste left the count where it was, so the send
 * was reported as never landing while the text sat in the prompt.
 */
export function composerTookPaste(
  paneBefore: string,
  paneAfter: string,
  expectedText: string,
  pastedText = expectedText,
): boolean {
  // A line that draws nothing is no sign of the paste.
  const expected = asDrawn(drawnText(expectedText) ? expectedText : confirmationLine(pastedText))
  const pasted = asDrawn(pastedText)
  // What every drawing keeps, as the last reading and the log compare it.
  const compact = visible
  const wanted = compact(expected)
  if (!wanted) {
    return true
  }
  const drawnAfter = composerText(paneAfter)
  const drawnBefore = composerText(paneBefore)
  if (drawnAfter === undefined && drawnBefore === undefined) {
    // No composer to read. Not every pane draws one -- an agent mid-dialog, or
    // something that is not the CLI at all -- and the pane itself is then the
    // only evidence there is.
    const compactAfter = compact(paneAfter)
    const compactBefore = compact(paneBefore)
    const allAdded =
      pastedPlaceholderCount(compactAfter, pasted) -
      pastedPlaceholderCount(compactBefore, pasted)
    if (allAdded > 0) {
      return (
        allAdded === 1 &&
        qualifyingPasteCount(compactAfter, pasted) -
          qualifyingPasteCount(compactBefore, pasted) ===
          1
      )
    }
    return (
      paneEvidenceCount(paneAfter, expected, pasted) >
      paneEvidenceCount(paneBefore, expected, pasted)
    )
  }
  // The CLI's own hint is not anybody's text, on either side of the paste.
  // Read as content it made a composer that is empty look like one holding
  // the very words being waited for.
  const after = composerHoldsText(paneAfter) ? compact(drawnAfter || '') : ''
  if (!after) {
    return false
  }
  // A composer holding only the CLI's own hint is holding nothing of anyone's,
  // and the hint names files and commands. Counted as text that was already
  // there, a paste of exactly one of those words looked like no change at all,
  // and the send was reported as never landing.
  const before = composerHoldsText(paneBefore) ? compact(drawnBefore || '') : ''
  // A paste too large to echo is shown as a placeholder instead of its text,
  // and only a send big enough to have produced one may claim it.
  const plainAfter = withoutPlaceholders(after, pasted).replace(/^[>\u276f]/u, '')
  const plainBefore = withoutPlaceholders(before, pasted).replace(/^[>\u276f]/u, '')
  const newPlaceholders = pastedPlaceholderCount(after, pasted) - pastedPlaceholderCount(before, pasted)
  if (newPlaceholders > 0) {
    return newPlaceholders === 1 &&
      qualifyingPasteCount(after, pasted) - qualifyingPasteCount(before, pasted) === 1 &&
      plainAfter === plainBefore
  }
  const occurrences = (haystack: string, needle: string) => {
    let found = 0
    let index = 0
    for (;;) {
      const at = haystack.indexOf(needle, index)
      if (at < 0) {
        return found
      }
      found += 1
      index = at + needle.length
    }
  }
  // One more than the composer already held. The same text may have been
  // typed there and left, and its mere presence would prove nothing.
  if (occurrences(plainAfter, wanted) > occurrences(plainBefore, wanted)) {
    return true
  }
  // Long logical lines scroll within the CLI's bounded composer. An empty
  // composer gaining a substantial suffix of the paste is still evidence;
  // the caller waits for this rendering to settle before pressing Enter.
  return drawnBefore !== undefined &&
    !before &&
    plainAfter.length >= 64 &&
    plainAfter.length < wanted.length &&
    wanted.endsWith(plainAfter)
}

/**
 * Puts text in a tmux paste buffer from stdin. As an argument it was refused
 * past tmux's 16 KiB command limit, and the failure quoted the whole message.
 */
async function loadTmuxBuffer(
  buffer: string,
  text: string,
  options: { socket?: string; timeout?: number } = {},
): Promise<void> {
  try {
    const command = execTmux(['load-buffer', '-b', buffer, '-'], options)
    command.child.stdin?.on('error', () => undefined)
    command.child.stdin?.end(text)
    await command
  } catch {
    // Nothing was pasted. tmux's own error repeats its command line, so it
    // is not passed on, as the cause or otherwise.
    throw new TerminalPasteRefusedError()
  }
}

export type SubmitKey = 'Enter' | 'queue'

/**
 * The key that submits a confirmed queued paste, from the last reading, the
 * event log read before the pane: Enter only when both show background shells
 * as all that runs -- the log's turn over with a shell running and no agent,
 * and the pane's busy row, which may be that wait -- since Copilot would hold
 * Ctrl+Q until they end. Cut to its key, the row may also be a turn begun
 * since the log was read, so the caller reads the log again before Enter.
 * Without the row Copilot is idle: Ctrl+Q sends from an idle prompt and waits
 * behind a turn, so no reading can be outrun. Nothing when no live prompt has
 * the keyboard, or the prompt visibly is not this paste.
 *
 * The last reading takes a live prompt by the same rule as the reading before
 * the paste, a prompt without a footer included: a stricter one would leave a
 * typed message unsent. `confirmed` is the prompt as the paste's confirmation
 * drew it, without whitespace.
 */
export function queuedSubmitKey(
  pane: string,
  log: BackgroundShellsEvidence | undefined,
  pasted: string,
  confirmed?: string,
): SubmitKey | undefined {
  if (!terminalInputReady(pane, true) || composerContradictsPaste(readComposer(pane)?.body, pasted, confirmed)) {
    return undefined
  }
  const besideShells = log?.turnOver === true && log.shellsRunning && idleButForBackgroundShells(pane) === 'shells'
  return besideShells ? 'Enter' : 'queue'
}

/**
 * Whether the prompt, read without its own marker and compared without
 * whitespace, visibly is not this paste as its confirmation saw it
 * (`confirmed`). Unread, nothing is known; empty contradicts. All of the
 * paste plus anything else is never ours alone, even when it was confirmed
 * that way. A collapse marker our text doesn't quote is ours only as the one
 * marker the confirmation drew. Otherwise what every drawing keeps, all a
 * person sees but whitespace and variation selectors, decides. All of the
 * paste is ours. What the confirmation saw allows only its own continuation:
 * seen whole, only the whole; seen as its collapse marker, only that marker or
 * the whole; seen as a part (scrolled, or longer than the prompt) or unread,
 * also its end scrolled into view (a paste leaves the cursor there), long
 * enough to be it (at least 32 characters, or all of a shorter paste's) or
 * unchanged since the confirmation drew it. Unread means the confirmation
 * found the paste in the pane but could not read a prompt, so nothing it saw
 * narrows the part. A paste without any must be drawn as its confirmation
 * drew it. Zero-width joiners count, in place, in every comparison once the
 * prompt changed since the confirmation and either reading drew one.
 */
export function composerContradictsPaste(
  composer: string | undefined,
  pasted: string,
  confirmed?: string,
): boolean {
  if (composer === undefined) return false
  const bare = composer.trim()
  if (!bare || COMPOSER_PLACEHOLDERS.some((pattern) => pattern.test(bare))) return true
  const drawn = compactComposer(composer)
  // tmux draws a lone surrogate as the replacement character.
  const own = compactComposer(asDrawn(pasted))
  if (own && drawn.includes(own)) return drawn !== own
  const markers = drawnPlaceholders(drawn, pasted)
  if (markers.length) return !(markers.length === 1 && markers[0][0] === drawn && drawn === confirmed)
  // Joiners count once the prompt changed since the confirmation and either
  // reading drew one: the new reading must then match our text with its
  // joiners. Unchanged, or none drawn (tmux or Copilot may drop them), they
  // don't count. The cost: a terminal that drops some joiners and scrolls
  // between the readings is refused.
  const keepJoiners = confirmed !== undefined && drawn !== confirmed &&
    (confirmed + drawn).includes('\u200d')
  const ownVisible = visible(asDrawn(pasted), keepJoiners)
  if (!ownVisible) return drawn !== confirmed
  const drawnVisible = visible(drawn, keepJoiners)
  if (drawnVisible === ownVisible) return false
  // What the confirmation saw allows only its own continuation: seen whole or
  // as its marker, only that (or, for the marker, the whole text) is ours. A
  // part seen, or nothing read, may be a part of it now.
  const saw = confirmed === undefined ? 'unread'
    : visible(confirmed) === visible(asDrawn(pasted)) ? 'whole'
      : drawnPlaceholders(confirmed, pasted).length ? 'marker'
        : 'part'
  if (saw === 'whole' || saw === 'marker') return true
  return !(ownVisible.endsWith(drawnVisible) &&
    (drawnVisible.length >= Math.min(ownVisible.length, 32) || drawn === confirmed))
}

/**
 * What every drawing of a text keeps: everything a person sees, accents and
 * symbols included (tmux gives them back as they are), composed canonically.
 * Only whitespace (the prompt wraps lines), control and format characters
 * and variation selectors go; zero-width joiners stay with `keepJoiners`.
 */
function visible(value: string, keepJoiners = false): string {
  return value.normalize('NFC').replace(keepJoiners
    ? /(?!\u200d)[\s\p{Cc}\p{Cf}\p{Variation_Selector}]/gu
    : /[\s\p{Cc}\p{Cf}\p{Variation_Selector}]/gu, '')
}

const terminalEscape = String.fromCharCode(27)
const terminalBell = String.fromCharCode(7)
// Tried in order at each escape: CSI (colours, cursor moves); OSC (titles,
// hyperlinks) ended by BEL or ST; DCS, SOS, PM and APC strings ended by ST;
// any other escape with its final byte; and a stray escape or bell.
const ansiSequence = new RegExp(
  [
    `${terminalEscape}\\[[0-?]*[ -/]*[@-~]`,
    `${terminalEscape}\\][^${terminalBell}${terminalEscape}]*(?:${terminalBell}|${terminalEscape}\\\\)`,
    `${terminalEscape}[PX^_][^${terminalEscape}]*${terminalEscape}\\\\`,
    `${terminalEscape}[ -/]*[0-~]`,
    `[${terminalEscape}${terminalBell}]`,
  ].join('|'),
  'g',
)

/** Text without terminal escape sequences: what a terminal draws of it. */
export function stripAnsi(value: string): string {
  return value.replace(ansiSequence, '')
}

/**
 * A message as Copilot draws it: escape sequences as what they do, and a lone
 * surrogate as the replacement character (`String.prototype.toWellFormed`,
 * which the ES2023 library this builds against does not declare).
 */
export function asDrawn(value: string): string {
  return stripAnsi(value).replace(/\p{Cs}/gu, '\ufffd')
}

/**
 * A message as it is typed: every line break one line feed. tmux pastes each
 * line feed as a carriage return, so a CRLF would arrive as two breaks, and
 * Copilot's collapse marker would count lines the message doesn't have.
 */
export function typedText(value: string): string {
  return value.replace(/\r\n|[\r\u0085\u2028\u2029]/gu, '\n')
}

/**
 * The one text a message is compared by, in the prompt's last reading and in
 * the log: what every drawing of it keeps.
 */
export function drawnText(value: string): string {
  return visible(asDrawn(value))
}

/** A prompt's text without whitespace, as a paste's confirmation and the last reading compare it. */
function compactComposer(value: string): string {
  return value.replace(/\s+/gu, '')
}

/**
 * Presses Enter, or Copilot's queue key Ctrl+Q, checking the owner right
 * before it. A terminal with flow control on takes Ctrl+Q as XON before
 * Copilot sees it, so it is off for that key.
 */
async function pressSubmitKey(
  target: string,
  key: SubmitKey,
  sameOwner: () => Promise<boolean>,
): Promise<void> {
  const press = async (keys: string[]) => {
    if (!(await sameOwner())) {
      throw new Error('The terminal owner changed before the message was submitted')
    }
    await execTmux(['send-keys', '-t', target, ...keys])
  }
  // Ctrl+Q needs flow control off: see `withoutFlowControl`.
  return press(key === 'Enter' ? ['Enter'] : ['-H', '11'])
}

/**
 * Runs `run` with the pane's flow control off, so Ctrl+Q reaches Copilot, and
 * restores it. Restoring is best effort: it never turns a key that was sent
 * into an uncertain delivery.
 */
async function withoutFlowControl<T>(target: string, run: () => Promise<T>): Promise<T> {
  const paneTty = (await execTmux(['display-message', '-p', '-t', target, '#{pane_tty}'])).stdout.trim()
  const restoreIxon = paneTty !== '' &&
    /(^|[\s;])ixon([\s;]|$)/.test((await execFileAsync('stty', ['-F', paneTty, '-a'])).stdout)
  if (restoreIxon) await execFileAsync('stty', ['-F', paneTty, '-ixon'])
  try {
    return await run()
  } finally {
    if (restoreIxon) await execFileAsync('stty', ['-F', paneTty, 'ixon']).catch(() => undefined)
  }
}

interface TmuxBuffers {
  /** Loads text into a new named buffer and returns its name. */
  load(prefix: string, text: string, options?: { timeout?: number }): Promise<string>
  /** Records a buffer that `paste-buffer -d` has already deleted. */
  pasted(buffer: string): void
}

/**
 * Runs `run` with buffers it loads, and deletes any it did not paste. A
 * buffer counts from before its load: a load can fail or time out after tmux
 * stored the text. Deletion is best effort and never replaces the outcome.
 */
async function withTmuxBuffers<T>(
  socket: string | undefined,
  run: (buffers: TmuxBuffers) => Promise<T>,
): Promise<T> {
  const unpasted = new Set<string>()
  try {
    return await run({
      load: async (prefix, text, options = {}) => {
        const buffer = `${prefix}-${randomUUID()}`
        unpasted.add(buffer)
        await loadTmuxBuffer(buffer, text, { ...options, socket })
        return buffer
      },
      pasted: (buffer) => {
        unpasted.delete(buffer)
      },
    })
  } finally {
    for (const buffer of unpasted) {
      await execTmux(['delete-buffer', '-b', buffer], { timeout: 2_000, socket }).catch(() => undefined)
    }
  }
}

/**
 * Waits until the composer shows the paste the same way in two captures in a
 * row, or until `timeoutMs` has passed, and says how long that took and
 * whether the last capture had a readable composer.
 */
async function waitForComposerPaste(
  target: string,
  paneBefore: string,
  expected: string,
  pasted: string,
  timeoutMs: number,
  observeWorking: boolean,
): Promise<{
  confirmed: boolean
  elapsedMs: number
  composerReadable: boolean
  working?: boolean
  /** The prompt as the confirming reading drew it, without whitespace, when it could be read. */
  composer?: string
}> {
  const started = Date.now()
  let previousMatch: string | undefined
  for (;;) {
    const pane = await capturePane(target)
    const drawn = composerText(pane)
    if (
      composerTookPaste(paneBefore, pane, expected, pasted)
    ) {
      const rendered = drawn ?? pane
      if (rendered === previousMatch) {
        const working = observeWorking
          ? isTerminalAgentWorking(pane) ? true : isTerminalVisiblyIdle(pane) ? false : undefined
          : undefined
        const body = readComposer(pane)?.body
        return {
          confirmed: true,
          elapsedMs: Date.now() - started,
          composerReadable: drawn !== undefined,
          working,
          ...(body !== undefined ? { composer: compactComposer(body) } : {}),
        }
      }
      previousMatch = rendered
    } else {
      previousMatch = undefined
    }
    const elapsedMs = Date.now() - started
    if (elapsedMs >= timeoutMs) {
      return { confirmed: false, elapsedMs, composerReadable: drawn !== undefined }
    }
    const interval = elapsedMs < SLOW_PASTE_CONFIRMATION_MS ? 50 : 100
    await new Promise((resolve) => setTimeout(resolve, Math.min(interval, timeoutMs - elapsedMs)))
  }
}

/** Whether a tmux command failed because there is no server left to ask. */

async function tmuxTargetForPid(
  pid: number,
  expectedTarget?: string,
): Promise<{ target: string; rootPid: number } | undefined> {
  const sockets = expectedTarget === undefined ? await tmuxSockets() : [tmuxTargetSocket(expectedTarget)]
  const panes = await Promise.allSettled(sockets.map(async (socket) => ({
    socket,
    output: await listPaneTargets(socket),
  })))
  const ancestors = await processAncestors(pid)
  for (const candidate of panes) {
    if (candidate.status === 'rejected') continue
    const { output, socket } = candidate.value
    for (const line of output.split('\n')) {
      const [panePid, target] = line.split('\t', 2)
      const root = Number.parseInt(panePid, 10)
      if (target && ancestors.has(root)) {
        return { target: tmuxTarget(target, socket), rootPid: root }
      }
    }
  }
  const failure = panes.find((candidate) => candidate.status === 'rejected')
  if (failure) throw failure.reason
  return undefined
}

async function listPaneTargets(socket?: string): Promise<string> {
  let output = ''
  try {
    output = (
      await execTmux([
        'list-panes',
        '-a',
        '-F',
        // The pane id rather than `session:window.pane`. The index form is
        // recomputed whenever panes are moved, closed, or renumbered, so a
        // target resolved before an await could name a different pane by the
        // time it is used -- and killing it would take somebody else's work.
        // A pane id belongs to one pane for as long as it exists.
        '#{pane_pid}\t#{pane_id}',
      ], { socket })
    ).stdout
  } catch (error) {
    if (tmuxNotInstalled(error)) {
      return ''
    }
    // Killing the last pane in the last session ends tmux itself, and the
    // next lookup then fails rather than reporting nothing. That is the
    // ordinary way the last session goes, so it reads as absence: raising here
    // reported failure for work that had already succeeded.
    if (await noServerOnTmuxSocket(error, socket)) {
      return ''
    }
    throw error
  }
  return output
}

/**
 * Whether a process is still there to be ended.
 *
 * Signal 0 asks the kernel directly and returns without waiting, so this adds
 * no moment between the last check and the teardown. Reading `/proc` here
 * instead put an await after confirmation, and a turn started at the terminal
 * inside it went down with the pane.
 */
function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // Alive but not ours to signal is still alive.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

async function processAncestors(pid: number): Promise<Set<number>> {
  const ancestors = new Set<number>()
  let current = pid
  while (current > 1 && !ancestors.has(current)) {
    ancestors.add(current)
    try {
      const stat = await readFile(`/proc/${current}/stat`, 'utf8')
      const fields = stat.slice(stat.lastIndexOf(')') + 1).trim().split(/\s+/)
      current = Number.parseInt(fields[1], 10)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        break
      }
      throw error
    }
  }
  return ancestors
}
