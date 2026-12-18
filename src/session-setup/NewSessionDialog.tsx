import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  Folder,
  FolderOpen,
  History,
  Plus,
} from 'lucide-react'
import type {
  AgentProvider,
  ComputerSummary,
  DirectoryListing,
  ManagedSession,
  RuntimeModelOption,
} from '../../shared/contracts'
import {
  DEFAULT_SESSION_PROVIDER,
  type NewSessionBackendSetting,
} from '../../shared/settings-profile'
import {
  activateSession,
  createSession,
  getProviderRuntimeOptions,
  listDirectories,
  listHistory,
} from '../api'
import { DialogActions, DialogFrame } from '../components/DialogFrame'
import { usePreviewFeature } from '../preview-features'
import type { PendingSessionCreation } from '../SessionNavigation'
import {
  providerName,
  sessionKey,
  shortPath,
} from '../session-presentation'
import {
  agentModeName,
  computerProviders,
  newSessionRuntimeInput,
  normalizedRuntimeSelection,
} from './runtime-presentation'
import type {
  DefaultRuntimeSettings,
  DefaultSessionFolders,
} from './types'

export type SessionStartRequest = (options: {
  launchId?: string
  expectedLifecycleGeneration?: string
  assertPairingCurrent(): void
}) => Promise<ManagedSession>

type SetupDetail = 'defaults' | 'folder'

function SessionSetupDetail({ kind, label, value, openDetail, onDetailChange, children }: {
  kind: SetupDetail
  label: string
  value: string
  openDetail: SetupDetail | null
  onDetailChange: (detail: SetupDetail | null) => void
  children: ReactNode
}) {
  const id = useId()
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const expanded = openDetail === kind
  const folder = kind === 'folder'

  useLayoutEffect(() => {
    const button = trigger.current
    const overlay = popover.current
    const form = button?.form
    const actions = form?.querySelector('.dialog__actions')
    if (!expanded || !button || !overlay || !form || !actions) return

    const place = () => {
      const { top, bottom } = button.getBoundingClientRect()
      const port = form.getBoundingClientRect()
      // The action row bounds the space below, including in an overflowing form.
      const above = top - port.top
      const below = Math.min(port.bottom, actions.getBoundingClientRect().top) - bottom
      overlay.toggleAttribute('data-above', above > below)
      overlay.style.setProperty('--setup-detail-room', `${Math.floor(Math.max(0, above, below))}px`)
    }

    place()
    const resize = new ResizeObserver(place)
    for (const element of [form, button, actions]) resize.observe(element)
    form.addEventListener('scroll', place, { passive: true })
    return () => {
      resize.disconnect()
      form.removeEventListener('scroll', place)
    }
  }, [expanded])

  useEffect(() => {
    if (!expanded) return
    const close = (restoreFocus = true) => {
      onDetailChange(null)
      if (restoreFocus) trigger.current?.focus({ preventScroll: true })
    }
    const onOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Element && !wrapper.current?.contains(event.target)) {
        close(!event.target.closest('button, input, select, textarea, a[href], label, [tabindex]:not([tabindex="-1"])'))
      }
    }
    const onBackdropPress = (event: MouseEvent) => {
      if (event.target !== wrapper.current?.closest('.dialog-backdrop')) return
      // The backdrop normally dismisses the entire dialog on mouse down.
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      event.preventDefault()
      close()
    }
    document.addEventListener('click', onOutsideClick, true)
    document.addEventListener('mousedown', onBackdropPress, true)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('click', onOutsideClick, true)
      document.removeEventListener('mousedown', onBackdropPress, true)
      document.removeEventListener('keydown', onEscape)
    }
  }, [expanded, onDetailChange])

  return (
    <div
      className={`new-session-dialog__detail ${folder ? 'new-session-dialog__folder' : 'field__hint'}`}
      onBlur={(event) => {
        const next = event.relatedTarget
        if (expanded && next && next !== event.currentTarget.closest('.new-session-dialog') &&
            !event.currentTarget.contains(next)) onDetailChange(null)
      }}
      ref={wrapper}
    >
      <button
        aria-controls={id}
        aria-expanded={expanded}
        aria-label={label}
        className={folder ? 'folder-picker__path' : undefined}
        onClick={() => {
          onDetailChange(expanded ? null : kind)
          trigger.current?.focus({ preventScroll: true })
        }}
        ref={trigger}
        type="button"
      >
        {children}
        <ChevronDown aria-hidden="true" size={14} />
      </button>
      <div
        aria-label={folder ? 'Full start folder' : 'Full defaults'}
        className="new-session-dialog__detail-popover"
        hidden={!expanded}
        id={id}
        ref={popover}
        role="region"
        tabIndex={0}
      >
        {value}
      </div>
    </div>
  )
}

export function NewSessionDialog({
  open,
  computers,
  defaultComputerId,
  defaultRuntimes,
  defaultSessionFolders,
  defaultBackend,
  creationError,
  onClose,
  onCreating,
  onCreated,
}: {
  open: boolean
  computers: ComputerSummary[]
  defaultComputerId?: string
  defaultRuntimes: DefaultRuntimeSettings
  defaultSessionFolders: DefaultSessionFolders
  defaultBackend: NewSessionBackendSetting
  creationError?: string
  onClose: () => void
  /** Starts it: the app opens it at once and sends `request` for it, under one launch identity if it has one. */
  onCreating: (
    creation: Omit<PendingSessionCreation, 'id' | 'before' | 'failure'> & { lifecycleGeneration?: string },
    request: SessionStartRequest,
  ) => void
  /** A previous session opened again. */
  onCreated: (session: ManagedSession) => void
}) {
  const uiV2 = usePreviewFeature('uiV2')
  const [computerId, setComputerId] = useState('')
  const [provider, setProvider] = useState<AgentProvider>(DEFAULT_SESSION_PROVIDER)
  const [cwd, setCwd] = useState('~')
  const [directoryListing, setDirectoryListing] =
    useState<DirectoryListing>()
  const [loadingDirectories, setLoadingDirectories] = useState(false)
  const [directoryComputerId, setDirectoryComputerId] = useState<string>()
  const directoryRequest = useRef(0)
  const [terminalBacked, setTerminalBacked] = useState(true)
  const [allowAllPermissions, setAllowAllPermissions] = useState(true)
  const [mode, setMode] = useState<'new' | 'previous'>('new')
  const [openDetail, setOpenDetail] = useState<SetupDetail | null>(null)
  const startsInId = useId()
  const compact = uiV2 && mode === 'new'
  const Selectors = compact ? 'div' : Fragment
  const [history, setHistory] = useState<ManagedSession[]>([])
  const [historyKey, setHistoryKey] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [runtimeLoading, setRuntimeLoading] = useState(false)
  const [runtimeError, setRuntimeError] = useState<string>()
  const [providerRuntimeModels, setProviderRuntimeModels] =
    useState<RuntimeModelOption[]>()
  const available = useMemo(
    () => computers.filter((computer) => computer.online),
    [computers],
  )
  const initialized = useRef(false)
  const initialSelection = useRef<string | undefined>(undefined)
  const dialogGeneration = useRef(0)

  useEffect(() => {
    if (!open) {
      dialogGeneration.current += 1
      return
    }
    setSubmitting(false)
  }, [open])

  useEffect(() => {
    if (!open) {
      initialized.current = false
      initialSelection.current = undefined
      return
    }
    // Opening the dialog is what fills it in. `available` and the stored
    // folders are rebuilt whenever any computer event arrives -- a node going
    // online, a status refresh on returning to the tab -- and re-running this
    // while the dialog is open threw away the provider, mode, folder, and
    // previous session the reader had already chosen.
    if (initialized.current) {
      return
    }
    const initialComputerId =
      available.find((computer) => computer.id === defaultComputerId)?.id ||
      available[0]?.id || ''
    // Opening before the first computer snapshot has landed leaves nothing to
    // choose. Marking the dialog filled in at that point stranded it: the
    // computers arrived, this returned at the guard above, and Create stayed
    // disabled with no computer selected until the dialog was reopened.
    if (!initialComputerId) {
      return
    }
    initialized.current = true
    initialSelection.current = initialComputerId
    setComputerId(initialComputerId)
    setProvider(DEFAULT_SESSION_PROVIDER)
    setCwd(defaultSessionFolders[initialComputerId]?.trim() || '~')
    setDirectoryComputerId(initialComputerId)
    setDirectoryListing(undefined)
    setTerminalBacked(defaultBackend !== 'sdk')
    setAllowAllPermissions(true)
    setMode('new')
    setOpenDetail(null)
    setHistoryKey('')
    setError(undefined)
    setLoadingHistory(true)
    void listHistory()
      .then(setHistory)
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : String(caught))
      })
      .finally(() => setLoadingHistory(false))
  }, [open, defaultComputerId, defaultSessionFolders, defaultBackend, available])

  // The chosen computer can be unpaired, or go offline, while the dialog is
  // still open. Left alone the selection stays truthy and Create stays
  // enabled, so submitting aimed at a computer that is no longer there. Only
  // the computer and its folder are reconciled; provider and mode remain
  // what the reader chose.
  useEffect(() => {
    if (!open || !initialized.current) {
      return
    }
    if (initialSelection.current !== undefined) {
      if (computerId !== initialSelection.current) return
      initialSelection.current = undefined
    }
    if (available.some((computer) => computer.id === computerId)) {
      return
    }
    const nextComputerId =
      available.find((computer) => computer.id === defaultComputerId)?.id ||
      available[0]?.id || ''
    directoryRequest.current += 1
    setComputerId(nextComputerId)
    setCwd('')
    setDirectoryListing(undefined)
    setDirectoryComputerId(undefined)
    setLoadingDirectories(Boolean(nextComputerId))
    setHistoryKey('')
  }, [open, computerId, available, defaultComputerId])

  useEffect(() => {
    if (!open || mode !== 'new' || !computerId) {
      return
    }
    let active = true
    const request = ++directoryRequest.current
    const initialPath = defaultSessionFolders[computerId]?.trim() || '~'
    setLoadingDirectories(true)
    setError(undefined)
    const listingRequest = initialPath.startsWith('/')
      ? listDirectories(computerId, initialPath, 'all')
      : listDirectories(computerId, initialPath)
    void listingRequest
      .then((listing) => {
        if (active && request === directoryRequest.current) {
          setDirectoryListing(listing)
          setCwd(listing.path)
          setDirectoryComputerId(computerId)
        }
      })
      .catch((caught: unknown) => {
        if (active && request === directoryRequest.current) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
      .finally(() => {
        if (active && request === directoryRequest.current) {
          setLoadingDirectories(false)
        }
      })
    return () => {
      active = false
    }
  }, [computerId, defaultSessionFolders, mode, open])

  useEffect(() => {
    if (!open || mode !== 'new' || !computerId) {
      return
    }
    let active = true
    setRuntimeLoading(true)
    setRuntimeError(undefined)
    setProviderRuntimeModels(undefined)
    void getProviderRuntimeOptions(computerId, provider)
      .then(({ models }) => {
        if (active) {
          setProviderRuntimeModels(models)
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setRuntimeError(
            caught instanceof Error ? caught.message : String(caught),
          )
        }
      })
      .finally(() => {
        if (active) {
          setRuntimeLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [
    computerId,
    mode,
    open,
    provider,
  ])

  if (!open) {
    return null
  }

  async function browseDirectory(path: string) {
    const request = ++directoryRequest.current
    setLoadingDirectories(true)
    setError(undefined)
    try {
      const listing = await (cwd.startsWith('/')
        ? listDirectories(computerId, path, 'all')
        : listDirectories(computerId, path))
      if (request === directoryRequest.current) {
        setDirectoryListing(listing)
        setCwd(listing.path)
        setDirectoryComputerId(computerId)
      }
    } catch (caught) {
      if (request === directoryRequest.current) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      if (request === directoryRequest.current) {
        setLoadingDirectories(false)
      }
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const submittedGeneration = dialogGeneration.current
    setSubmitting(true)
    setError(undefined)
    try {
      const computer = available.find((entry) => entry.id === computerId)
      if (
        !computer ||
        (mode === 'new' && (
          directoryComputerId !== computerId || !cwd.trim()
        ))
      ) {
        throw new Error('Choose an available computer and wait for its folder to load.')
      }
      if (mode === 'new') {
        const createInTmux =
          computerProviders(computer).find((entry) => entry.id === provider)?.terminalBacked === true
            ? terminalBacked
            : false
        const input = {
          cwd,
          provider,
          terminalBacked: createInTmux,
          allowAllPermissions,
          ...newSessionRuntimeInput(defaultRuntimes[provider], providerRuntimeModels),
        }
        // The app sends it, and sends it again as it was on Try again.
        onCreating(
          { computerId, cwd, executionMode: createInTmux ? 'tmux' : 'sdk', provider, lifecycleGeneration: computer.lifecycleGeneration },
          ({ launchId, expectedLifecycleGeneration }) => {
            const pairingArgument: [generation?: string] = expectedLifecycleGeneration === undefined ? [] : [expectedLifecycleGeneration]
            return createSession(computerId, launchId ? { ...input, launchId } : input, ...pairingArgument)
          },
        )
      } else {
        const previous = history.find(
          (session) =>
            sessionKey(session) === historyKey &&
            session.computerId === computerId &&
            available.some((computer) => computer.id === session.computerId) &&
            !session.isOpen,
        )
        if (!previous) {
          throw new Error('Choose a previous session')
        }

        const opened = await activateSession(previous.computerId, previous.id)
        if (dialogGeneration.current === submittedGeneration) {
          onCreated(opened)
        }
      }
    } catch (caught) {
      if (dialogGeneration.current === submittedGeneration) {
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      if (dialogGeneration.current === submittedGeneration) {
        setSubmitting(false)
      }
    }
  }

  const previousSessions = history.filter(
    (session) => session.computerId === computerId && !session.isOpen,
  )
  const selectedComputer = available.find(
    (computer) => computer.id === computerId,
  )
  const providers = computerProviders(selectedComputer)
  const selectedProvider = providers.find((entry) => entry.id === provider)
  const savedDefaultRuntime = defaultRuntimes[provider]
  const defaultRuntime = providerRuntimeModels
    ? normalizedRuntimeSelection(savedDefaultRuntime, providerRuntimeModels)
    : savedDefaultRuntime
  const defaultModel = defaultRuntime?.model.trim() || ''
  const defaultMode = `${agentModeName(savedDefaultRuntime.mode || 'interactive', provider)} mode`
  const modelSummary = [
    defaultModel,
    defaultModel && defaultRuntime?.reasoningEffort && `${defaultRuntime.reasoningEffort} effort`,
    defaultModel && `${defaultRuntime?.contextTier.replace('_', ' ')} context`,
  ].filter(Boolean).join(' · ')
  const runtimeSummary = [modelSummary, defaultMode].filter(Boolean).join(' · ')
  const setupError = error || creationError
  const failureLabel = error ? 'Session setup error.'
    : creationError ? 'Could not create session.'
    : runtimeError ? 'Could not load model options.' : undefined
  const defaultsLabel = failureLabel
    ? `${failureLabel} ${defaultMode}. Show details.`
    : `Defaults: ${runtimeSummary}`
  const details = failureLabel
    ? [setupError, runtimeError, `Defaults: ${runtimeSummary}`].filter(Boolean).join('\n\n')
    : runtimeSummary
  const startFolder = cwd || '~'
  const unavailableReason = !selectedProvider?.available ? selectedProvider?.unavailableReason : undefined
  const submitButton = (
    <button
      aria-describedby={compact ? startsInId : undefined}
      className={uiV2 ? 'primary-button' : 'primary-button dialog__submit'}
      disabled={
        submitting ||
        !selectedComputer ||
        Boolean(defaultModel && runtimeLoading) ||
        Boolean(defaultModel && runtimeError) ||
        (mode === 'new' && (
          !selectedProvider?.available || directoryComputerId !== computerId
        )) ||
        (mode === 'new'
          ? !cwd.trim()
          : !previousSessions.some((session) => sessionKey(session) === historyKey))
      }
      type="submit"
    >
      {submitting
        ? mode === 'new'
          ? 'Creating…'
          : 'Opening…'
        : mode === 'new'
          ? 'Create session'
          : 'Open session'}
    </button>
  )

  return (
    <DialogFrame
      className={compact ? 'new-session-dialog new-session-dialog--fit' : 'new-session-dialog'}
      eyebrow={uiV2 ? undefined : 'Conversation'}
      onClose={onClose}
      title={mode === 'previous' ? 'Open previous session' : uiV2 ? 'New session' : 'Choose a folder'}
    >
      <form onSubmit={submit}>
        <div className="dialog-tabs" role="tablist" aria-label="Session type">
          <button
            aria-selected={mode === 'new'}
            className={mode === 'new' ? 'dialog-tab dialog-tab--active' : 'dialog-tab'}
            onClick={() => setMode('new')}
            role="tab"
            type="button"
          >
            <Plus size={15} />
            New session
          </button>
          <button
            aria-selected={mode === 'previous'}
            className={
              mode === 'previous' ? 'dialog-tab dialog-tab--active' : 'dialog-tab'
            }
            onClick={() => {
              setOpenDetail(null)
              setMode('previous')
            }}
            role="tab"
            type="button"
          >
            <History size={15} />
            Open previous
          </button>
        </div>
        <Selectors {...(compact ? { className: 'new-session-dialog__selectors' } : {})}>
          <label className="field">
            <span>Computer</span>
            <select
              className="dialog-select"
              onChange={(event) => {
                const nextComputerId = event.target.value
                setOpenDetail(null)
                directoryRequest.current += 1
                setComputerId(nextComputerId)
                setProvider(DEFAULT_SESSION_PROVIDER)
                setHistoryKey('')
                setCwd(defaultSessionFolders[nextComputerId]?.trim() || '~')
                setDirectoryListing(undefined)
                setDirectoryComputerId(nextComputerId || undefined)
                setLoadingDirectories(Boolean(nextComputerId))
              }}
              value={computerId}
            >
              {available.map((computer) => (
                <option key={computer.id} value={computer.id}>
                  {computer.name}
                </option>
              ))}
            </select>
          </label>
          {mode === 'new' ? (
            <label className="field">
              <span>Agent provider</span>
              <select
                aria-label="Agent provider"
                className="dialog-select"
                onChange={(event) => {
                  setOpenDetail(null)
                  setProvider(event.target.value as AgentProvider)
                }}
                value={provider}
              >
                {providers.map((entry) => (
                  <option
                    disabled={!entry.available}
                    key={entry.id}
                    value={entry.id}
                  >
                    {entry.name}
                    {entry.available ? '' : ' — unavailable'}
                  </option>
                ))}
              </select>
              {!compact && unavailableReason ? (
                <small className="field__hint">
                  {unavailableReason}
                </small>
              ) : null}
              {!compact && defaultModel ? (
                <small className="field__hint">
                  New sessions use <strong>{defaultModel}</strong> with{' '}
                  {defaultRuntime?.reasoningEffort ? (
                    <>
                      <strong>{defaultRuntime.reasoningEffort}</strong> effort and{' '}
                    </>
                  ) : null}
                  <strong>
                    {defaultRuntime?.contextTier.replace('_', ' ')}
                  </strong>{' '}
                  context.
                </small>
              ) : null}
              {!compact && savedDefaultRuntime.mode ? (
                <small className="field__hint">
                  New sessions start in{' '}
                  <strong>{agentModeName(savedDefaultRuntime.mode, provider)}</strong>{' '}
                  mode.
                </small>
              ) : null}
              {!compact && runtimeError ? (
                <small className="field__hint">{runtimeError}</small>
              ) : null}
            </label>
          ) : null}
        </Selectors>
        {compact ? (
          <SessionSetupDetail
            kind="defaults"
            label={defaultsLabel}
            onDetailChange={setOpenDetail}
            openDetail={openDetail}
            value={details}
          >
            <span className={`new-session-dialog__defaults${failureLabel ? ' new-session-dialog__defaults--error' : ''}`}>
              {failureLabel ?? `Defaults${modelSummary ? `: ${modelSummary}` : ''}`}
            </span>
            <span className="new-session-dialog__default-mode">{defaultMode}</span>
          </SessionSetupDetail>
        ) : null}
        {compact && unavailableReason ? <p className="field__hint">{unavailableReason}</p> : null}
        {compact && failureLabel ? <p className="visually-hidden" role="alert">{failureLabel}</p> : null}
        {mode === 'new' ? (
          <div className="folder-picker">
            <div className="folder-picker__toolbar">
              <button
                aria-label="Parent folder"
                className="icon-button"
                disabled={!directoryListing?.parent || loadingDirectories}
                onClick={() =>
                  void browseDirectory(directoryListing?.parent || '~')
                }
                type="button"
              >
                <ChevronLeft size={18} />
              </button>
              {compact ? (
                <SessionSetupDetail
                  kind="folder"
                  label={`Start folder: ${startFolder}`}
                  onDetailChange={setOpenDetail}
                  openDetail={openDetail}
                  value={startFolder}
                >
                  <Folder aria-hidden="true" size={15} />
                  <strong>{startFolder}</strong>
                </SessionSetupDetail>
              ) : (
                <div className="folder-picker__path">
                  <Folder size={15} />
                  <strong>{directoryListing?.path || '~'}</strong>
                </div>
              )}
            </div>
            <div
              aria-label="Folders"
              className="folder-picker__list"
              role="listbox"
            >
              {loadingDirectories ? (
                <p>Loading folders…</p>
              ) : directoryListing?.directories.length ? (
                directoryListing.directories.map((directory) => (
                  <button
                    key={`${directory.name}:${directory.path}`}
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
            <p className={compact ? 'visually-hidden' : 'folder-picker__hint'} id={compact ? startsInId : undefined}>
              The session will start in <strong>{cwd || '~'}</strong>.
            </p>
            {selectedProvider?.terminalBacked ? (
              <label className="tmux-session-option">
                <input
                  aria-label={compact ? 'Create in tmux Opens a new window that remains accessible from SSH.' : undefined}
                  checked={terminalBacked}
                  onChange={(event) => setTerminalBacked(event.target.checked)}
                  type="checkbox"
                />
                <span>
                  <strong>Create in tmux</strong>
                  <small>
                    {compact ? 'Window stays accessible from SSH.' : 'Opens a new window that remains accessible from SSH.'}
                  </small>
                </span>
              </label>
            ) : null}
            <label className="tmux-session-option">
              <input
                aria-label={compact ? 'Allow all permissions Runs tools without asking for individual approval.' : undefined}
                checked={allowAllPermissions}
                onChange={(event) =>
                  setAllowAllPermissions(event.target.checked)
                }
                type="checkbox"
              />
              <span>
                <strong>Allow all permissions</strong>
                <small>
                  {compact ? 'Runs tools without asking.' : 'Runs tools without asking for individual approval.'}
                </small>
              </span>
            </label>
          </div>
        ) : (
          <label className="field">
            <span>Previous session</span>
            <select
              className="dialog-select history-select"
              disabled={loadingHistory || previousSessions.length === 0}
              onChange={(event) => setHistoryKey(event.target.value)}
              value={historyKey}
            >
              <option value="">
                {loadingHistory
                  ? 'Loading sessions…'
                  : previousSessions.length === 0
                    ? 'No closed sessions on this computer'
                    : 'Choose a session'}
              </option>
              {previousSessions.map((session) => (
                <option key={sessionKey(session)} value={sessionKey(session)}>
                  {session.title} — {providerName(session.provider)} —{' '}
                  {shortPath(session.cwd)}
                </option>
              ))}
            </select>
          </label>
        )}
        {!compact && setupError ? (
          <p className="form-error" role="alert">
            {setupError}
          </p>
        ) : null}
        {uiV2 ? (
          <DialogActions className="dialog__actions" primary={submitButton}
            cancel={<button className="secondary-button" onClick={onClose} type="button">Cancel</button>} />
        ) : submitButton}
      </form>
    </DialogFrame>
  )
}
