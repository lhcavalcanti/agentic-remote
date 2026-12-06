import { ChevronRight, LoaderCircle } from 'lucide-react'
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ActivityFocusHandoff } from './activity-focus'
import { activityStatusFromMessage, activityStatusLabel } from './activity-presentation'
import {
  activityDurationText,
  activitySummaryLabel,
  runningActivityTitle,
  type ActivitySummary,
} from './activity-runs'
import { PauseFollowingContext } from './sent-message'

/**
 * A running fold's time so far: what the owning computer has logged for it,
 * moving on once a second by as much as this page's monotonic clock has run
 * since that was learned. No clock's reading is set against the owning
 * computer's timestamps, so skew cannot shift it, and correcting the wall
 * clock cannot move it; it never goes back, nor below what was logged. Time
 * is counted once the wall clock is seen to move at all, so a page whose
 * clock stands still, as a test fixture's does, shows none passing.
 */
function useRunningTime(startedAt: number | undefined, logged: number | undefined): number | undefined {
  const [shown, setShown] = useState<{ startedAt: number; ms: number }>()
  useEffect(() => {
    if (startedAt === undefined || logged === undefined) return
    const since = performance.now()
    const wallSince = Date.now()
    let moving = false
    const timer = window.setInterval(() => {
      moving ||= Date.now() !== wallSince
      if (!moving) return
      const ms = logged + performance.now() - since
      setShown((previous) => ({
        startedAt,
        ms: previous?.startedAt === startedAt ? Math.max(previous.ms, ms) : ms,
      }))
    }, 1_000)
    return () => window.clearInterval(timer)
  }, [startedAt, logged])
  if (startedAt === undefined || logged === undefined) return undefined
  return Math.max(logged, shown?.startedAt === startedAt ? shown.ms : 0)
}

/**
 * Calls in a row, or the calls made inside an agent or a skill, as one line
 * saying what they did. It opens onto the calls, each of which still opens
 * onto its own details.
 */
export function ActivityFold({
  foldKey,
  summary,
  label,
  open,
  current,
  nested = false,
  onToggle,
  children,
}: {
  foldKey: string
  summary: ActivitySummary
  /** Begins the accessible name: "Activity", or whose calls these are. */
  label: string
  open: boolean
  /** The call running now is folded in here. */
  current: boolean
  /** Under an agent's or a skill's row, which already indents it. */
  nested?: boolean
  /** Stable for the whole transcript. */
  onToggle: (key: string, open: boolean) => void
  /** The calls, drawn only while open. */
  children: ReactNode
}) {
  const pauseFollowing = useContext(PauseFollowingContext)
  const focusHandoffRef = useContext(ActivityFocusHandoff)
  const callsId = useId()
  const foldRef = useRef<HTMLDivElement>(null)
  const articleRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const collapsedByReader = useRef(false)
  const idsRef = useRef(summary.ids)
  const { running } = summary
  const runningMs = useRunningTime(
    summary.startedAt,
    running && summary.startedAt !== undefined
      ? (summary.loggedUntil ?? summary.startedAt) - summary.startedAt
      : undefined,
  )

  // A call whose own row had keyboard focus before this update and is not
  // drawn now, folded in here, hands it to this line. Rows inside take it
  // first when they are drawn, as their effects run before this one.
  useLayoutEffect(() => {
    idsRef.current = summary.ids
    if (!focusHandoffRef?.current?.some((id) => summary.ids.includes(id))) return
    focusHandoffRef.current = undefined
    buttonRef.current?.focus({ preventScroll: true })
  })
  useLayoutEffect(() => {
    if (!focusHandoffRef) return
    const fold = foldRef.current
    return () => {
      if (fold?.contains(document.activeElement)) focusHandoffRef.current = idsRef.current
    }
  }, [focusHandoffRef])

  useLayoutEffect(() => {
    if (open || !collapsedByReader.current) return
    collapsedByReader.current = false
    // Closing pulls everything below up, which can leave the line above the
    // view; bring it back to where the reader is.
    articleRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])

  const failed = summary.failed ? ` · ${summary.failed} failed` : ''
  const runningLine = running
    ? `${activityStatusLabel(activityStatusFromMessage(running))}: ${runningActivityTitle(running)}`
    : undefined
  return (
    <div className={nested ? 'activity-fold' : 'activity-fold activity-run'} ref={foldRef}>
      <article
        className={`message message--activity ${current ? 'tool-activity-slot' : 'tool-activity-history'}${
          open ? ' message--activity-expanded' : ''
        }`}
        ref={articleRef}
      >
        <button
          aria-controls={open ? callsId : undefined}
          aria-expanded={open}
          aria-label={activitySummaryLabel(summary, label)}
          className={`activity-message activity-message--toggle activity-message--fold activity-message--${
            running ? 'running' : 'completed'
          }`}
          onClick={() => {
            if (open) collapsedByReader.current = true
            // Opening is the reader going somewhere, as scrolling up would be.
            else pauseFollowing()
            onToggle(foldKey, !open)
          }}
          ref={buttonRef}
          title={runningLine ? `${summary.text}${failed}\n${runningLine}` : `${summary.text}${failed}`}
          type="button"
        >
          <span aria-hidden="true" className="activity-message__glyph">
            {running ? <LoaderCircle className="activity-message__spinner activity-fold__spinner" size={10} /> : '●'}
          </span>
          <span className="activity-message__body">
            <span className="activity-fold__text">{summary.text}</span>
            {failed ? <span className="activity-fold__failed">{failed}</span> : null}
          </span>
          <span className="activity-message__duration">{activityDurationText(summary, runningMs)}</span>
          <ChevronRight aria-hidden="true" className="activity-message__chevron" size={12} />
          {runningLine ? <span className="activity-fold__running">{runningLine}</span> : null}
        </button>
      </article>
      {open ? (
        <div className="activity-fold__calls" id={callsId}>
          {children}
        </div>
      ) : null}
    </div>
  )
}
