import { ChevronRight, ListChecks, LoaderCircle } from 'lucide-react'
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
import { ConversationActivityStatus } from './ui/v2/components/ConversationActivityStatus'

/**
 * A running fold's time so far: from its first call's start to as far as
 * the owning computer's clock has got, which is what it has logged moved on
 * once a second by as much as this page's monotonic clock has run since that
 * was learned. No clock's reading is set against the owning computer's
 * timestamps, so skew cannot shift it, and correcting the wall clock cannot
 * move it. How far that clock has got never goes back, nor below what was
 * logged, so earlier calls joining the fold lengthen its time rather than
 * start it over. Time is counted once the wall clock is seen to move at all,
 * so a page whose clock stands still, as a test fixture's does, shows none
 * passing.
 */
function useRunningTime(startedAt: number | undefined, loggedUntil: number | undefined): number | undefined {
  const [reached, setReached] = useState<number>()
  const estimate = useRef<{ reached: number; offset?: number }>(undefined)
  const running = loggedUntil !== undefined
  useLayoutEffect(() => {
    const previous = estimate.current
    if (loggedUntil === undefined) {
      if (previous) previous.offset = undefined
      return
    }
    const baseline = Math.max(loggedUntil, previous?.reached ?? loggedUntil)
    const offset = baseline - performance.now()
    // A log update can advance the estimate, but cannot move its baseline back.
    estimate.current = { reached: baseline, offset: Math.max(previous?.offset ?? offset, offset) }
    setReached(baseline)
  }, [loggedUntil])
  useEffect(() => {
    if (!running) return
    const wallSince = Date.now()
    let moving = false
    const timer = window.setInterval(() => {
      moving ||= Date.now() !== wallSince
      const current = estimate.current
      if (!moving || current?.offset === undefined) return
      current.reached = Math.max(current.reached, current.offset + performance.now())
      setReached(current.reached)
    }, 1_000)
    return () => window.clearInterval(timer)
  }, [running])
  if (startedAt === undefined || loggedUntil === undefined) return undefined
  return Math.max(loggedUntil, reached ?? loggedUntil) - startedAt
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
  uiV2,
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
  uiV2?: boolean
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
    running && summary.startedAt !== undefined ? summary.loggedUntil ?? summary.startedAt : undefined,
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
            {uiV2 ? <ListChecks size={14} /> : running
              ? <LoaderCircle className="activity-message__spinner activity-fold__spinner" size={10} />
              : '●'}
          </span>
          <span className="activity-message__body">
            <span className="activity-fold__text">{summary.text}</span>
            {!uiV2 && failed ? <span className="activity-fold__failed">{failed}</span> : null}
          </span>
          {uiV2 && <ConversationActivityStatus
            failed={summary.failed}
            status={running ? activityStatusFromMessage(running) : 'completed'}
          />}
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
