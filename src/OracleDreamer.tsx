import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DREAMER_PROGRESS_REFRESH_MS,
  type DreamerProgressStatus,
  type DreamerSnapshot,
} from '../shared/dreamer'
import { DreamerApiError, getDreamer, saveDreamerSettings } from './dreamer-api'
import { preferredRefreshFailure, withinHubSnapshotTimeout } from './hub-reachability'
import { sessionActivityTime } from './session-presentation'
import './dreamer.css'

const reason = (error: unknown) => error instanceof Error ? error.message : 'Dreamer could not be reached.'
export const authoritativeRefresh = 'agentic-remote:authoritative-refresh'
let activeDreamerViews = 0

type RetryableRead = (error: unknown) => boolean
type AuthoritativeRead = (signal?: AbortSignal, retryable?: RetryableRead) => Promise<unknown>

interface AuthoritativeRefreshOptions {
  retryable?: RetryableRead
  onReadFailure?: (error: unknown) => void
}

export class AuthoritativeRefreshRequest extends Event {
  readonly pending: Promise<unknown>[] = []
  readonly options: AuthoritativeRefreshOptions

  constructor(type: string, options: AuthoritativeRefreshOptions = {}) {
    super(type)
    this.options = options
  }

  waitUntil(work: Promise<unknown>) {
    const report = this.options.onReadFailure
    this.pending.push(report ? work.catch((error: unknown) => {
      report(error)
      throw error
    }) : work)
  }
}

export function waitUntilAuthoritativeRefresh(event: Event, work: Promise<unknown> | AuthoritativeRead) {
  const request = event instanceof AuthoritativeRefreshRequest ? event : undefined
  const start = typeof work === 'function' ? work : () => work
  const retryable = request?.options.retryable
  const pending = retryable
    ? withinHubSnapshotTimeout((signal) => start(signal, (error) => signal.aborted || retryable(error)))
    : start()
  if (request) request.waitUntil(pending)
  else void pending.catch(() => undefined)
}

async function settleAuthoritativeRefresh(event: AuthoritativeRefreshRequest): Promise<void> {
  const settled = await Promise.allSettled(event.pending)
  const failed = preferredRefreshFailure(settled, event.options.retryable)
  if (failed) throw failed.reason
}

export async function dispatchAuthoritativeRefresh(
  retryable?: RetryableRead,
  onReadFailure?: (error: unknown) => void,
): Promise<void> {
  const event = new AuthoritativeRefreshRequest(authoritativeRefresh, { retryable, onReadFailure })
  window.dispatchEvent(event)
  await settleAuthoritativeRefresh(event)
}

/** A hub without Dreamer answers 503: that is its answer, not a failed refresh. */
function unlessUnavailable(work: Promise<unknown>, retryable?: RetryableRead): Promise<unknown> {
  return work.catch((caught: unknown) => {
    if (caught instanceof DreamerApiError && caught.status === 503 && !retryable?.(caught)) return undefined
    throw caught
  })
}

export function DreamerRefreshOwner() {
  useEffect(() => {
    const update = (event: Event) => {
      if (activeDreamerViews === 0) {
        waitUntilAuthoritativeRefresh(event, (signal, retryable) => unlessUnavailable(getDreamer(signal), retryable))
      }
    }
    window.addEventListener(authoritativeRefresh, update)
    return () => window.removeEventListener(authoritativeRefresh, update)
  }, [])
  return null
}

function useDreamer(active: boolean) {
  const [snapshot, publishSnapshot] = useState<DreamerSnapshot>()
  const [error, setError] = useState<string>()
  const latest = useRef<DreamerSnapshot | undefined>(undefined)
  const current = useRef(0)
  const acceptSnapshot = useCallback((next: DreamerSnapshot) => {
    if (latest.current && next.revision < latest.current.revision) return
    latest.current = next
    publishSnapshot(next)
    setError(undefined)
  }, [])
  const setSnapshot = useCallback((next: DreamerSnapshot) => {
    current.current += 1
    acceptSnapshot(next)
  }, [acceptSnapshot])
  const invalidateRead = useCallback(() => {
    current.current += 1
  }, [])
  const refresh = useCallback(async (rejectOnError = false, signal?: AbortSignal, retryable?: RetryableRead) => {
    const request = ++current.current
    try {
      const next = await getDreamer(signal)
      if (request === current.current) {
        acceptSnapshot(next)
        return latest.current
      }
      return undefined
    } catch (caught) {
      if (request === current.current && !retryable?.(caught)) {
        setError(reason(caught))
      }
      if (rejectOnError) throw caught
      return undefined
    }
  }, [acceptSnapshot])
  useEffect(() => {
    if (!active) return
    activeDreamerViews += 1
    let disposed = false
    void Promise.resolve().then(() => { if (!disposed) void refresh() })
    const update = () => { if (!disposed) void refresh() }
    const refreshAuthoritative = (event: Event) => {
      if (!disposed) {
        waitUntilAuthoritativeRefresh(event, (signal, retryable) => unlessUnavailable(refresh(true, signal, retryable), retryable))
      }
    }
    const timer = window.setInterval(update, 30_000)
    window.addEventListener(authoritativeRefresh, refreshAuthoritative)
    window.addEventListener('focus', update)
    return () => {
      disposed = true
      activeDreamerViews -= 1
      current.current += 1
      window.clearInterval(timer)
      window.removeEventListener(authoritativeRefresh, refreshAuthoritative)
      window.removeEventListener('focus', update)
    }
  }, [active, refresh])
  return { snapshot, setSnapshot, error, invalidateRead, refresh }
}

function ProgressTime({ at }: { at: string }) {
  const time = sessionActivityTime(at)
  return <time dateTime={time.dateTime} title={new Date(at).toLocaleString()}>{time.label}</time>
}

/** How current Dreamer's session progress is; nothing while Dreamer is off. */
function SessionProgressStatus({ progress }: {
  progress?: DreamerProgressStatus
}) {
  if (!progress) return null
  return (
    <>
      <p className="dialog-message">
        {progress.refreshedAt
          ? <>Session progress updated <ProgressTime at={progress.refreshedAt} /></>
          : 'Dreamer has not refreshed session progress yet'}
        {progress.nextRefreshAt
          ? <>; next refresh <ProgressTime at={progress.nextRefreshAt} /></>
          : null}
        .
      </p>
      {progress.staleComputers.length ? (
        <p className="dialog-message">
          Showing last-known progress for unreachable computers: {progress.staleComputers.join(', ')}.
        </p>
      ) : null}
      {progress.error ? <p className="form-error" role="status">{progress.error}</p> : null}
    </>
  )
}

export function DreamerSettings({ active = true }: { active?: boolean }) {
  const { snapshot, setSnapshot, error: loadError, invalidateRead, refresh } = useDreamer(active)
  const [draft, setDraft] = useState<{
    revision: number
    enabled: boolean
    timeZone: string
    base: { enabled: boolean; timeZone: string }
  }>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [saved, setSaved] = useState(false)
  const enabled = draft?.enabled ?? snapshot?.settings.enabled ?? false
  const timeZone = draft?.timeZone ?? snapshot?.settings.timeZone ?? ''
  const draftRevision = draft && snapshot &&
    draft.base.enabled === snapshot.settings.enabled &&
    draft.base.timeZone === snapshot.settings.timeZone
    ? snapshot.revision
    : draft?.revision
  function change(input: Partial<{ enabled: boolean; timeZone: string }>) {
    setDraft({
      revision: draft?.revision ?? snapshot?.revision ?? 0,
      enabled,
      timeZone,
      base: draft?.base ?? {
        enabled: snapshot?.settings.enabled ?? enabled,
        timeZone: snapshot?.settings.timeZone ?? timeZone,
      },
      ...input,
    })
    setSaved(false)
  }

  async function save() {
    if (!snapshot || saving) return
    setSaving(true)
    setError(undefined)
    setSaved(false)
    try {
      const next = await saveDreamerSettings({ revision: draftRevision ?? snapshot.revision, enabled, timeZone: timeZone.trim() })
      setSnapshot(next)
      setDraft(undefined)
      setSaved(true)
    } catch (caught) {
      invalidateRead()
      if (caught instanceof DreamerApiError && caught.status === 409) {
        const currentDraft = draft
        const refreshed = await refresh()
        if (refreshed) {
          if (
            currentDraft &&
            currentDraft.base.enabled === refreshed.settings.enabled &&
            currentDraft.base.timeZone === refreshed.settings.timeZone
          ) {
            setDraft({ ...currentDraft, revision: refreshed.revision })
            setError('Dreamer review data changed. Your settings are kept; save again.')
          } else {
            setDraft(undefined)
            setError('Dreamer settings changed elsewhere. Review the refreshed settings before saving again.')
          }
        } else {
          setError('Could not refresh Dreamer settings. Your changes are kept; refresh before saving again.')
        }
      } else setError(reason(caught))
    } finally { setSaving(false) }
  }

  return (
    <section aria-label="Dreamer settings" className="app-settings-section" id="settings-dreamer">
      <h4>Dreamer</h4>
      <p className="dialog-message">
        Enabling Dreamer opts this hub into a 02:00 metadata review and proactive
        Oracle analysis. While on, it refreshes session progress every{' '}
        {DREAMER_PROGRESS_REFRESH_MS / 60_000} minutes, holding each session&apos;s
        latest reply in memory, so Oracle and follow-up work stay current.
        Oracle may use the selected model to turn lifecycle findings into
        follow-up tasks; session work still starts only when you choose it.
      </p>
      <SessionProgressStatus progress={snapshot?.progress} />
      {!snapshot && !loadError ? <p className="dialog-message">Loading Dreamer...</p> : null}
      {snapshot?.available ? (
        <form onSubmit={(event) => { event.preventDefault(); void save() }}>
          <label className="dreamer-toggle">
            <input checked={enabled} disabled={saving} onChange={(event) => change({ enabled: event.target.checked })} type="checkbox" />
            Enable Dreamer
          </label>
          <label className="field">
            <span>Dreamer timezone</span>
            <input
              aria-describedby="dreamer-zone-hint"
              autoCapitalize="none"
              autoComplete="off"
              className="dialog-input"
              disabled={saving}
              maxLength={100}
              onChange={(event) => change({ timeZone: event.target.value })}
              required
              spellCheck={false}
              value={timeZone}
            />
          </label>
          <p className="dialog-message" id="dreamer-zone-hint">
            Use an IANA zone such as Europe/Berlin. This hub-wide choice stays fixed when a device travels.
          </p>
          <div className="dreamer-actions">
            <button className="secondary-button" disabled={saving} onClick={() => change({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })} type="button">
              Use this device&apos;s timezone
            </button>
            <button className="primary-button" disabled={saving} type="submit">{saving ? 'Saving...' : 'Save Dreamer'}</button>
          </div>
        </form>
      ) : null}
      {error || loadError || snapshot?.lastError ? (
        <p className="form-error" role="alert">{error ?? loadError ?? snapshot?.lastError}</p>
      ) : null}
      {snapshot && !snapshot.available && !snapshot.lastError ? <p role="alert">Dreamer is unavailable on this hub.</p> : null}
      {loadError ? (
        <button className="secondary-button" onClick={() => {
          void refresh().then((next) => {
            if (!next) return
            setDraft(undefined)
            setError(undefined)
            setSaved(false)
          })
        }} type="button">Retry Dreamer</button>
      ) : null}
      {saved ? <p className="dialog-message" role="status">Dreamer settings saved.</p> : null}
    </section>
  )
}
