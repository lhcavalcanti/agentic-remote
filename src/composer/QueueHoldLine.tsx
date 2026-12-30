import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { keepStatusRowFocus } from '../session-actions-focus'
import { queueHoldConsequences, queueHoldReason, queueHoldReasonParts, type QueueHold } from '../queue-hold'

export type QueueHoldAction = 'send' | 'skip'

/**
 * The queue waits behind a message that may not have arrived or was not sent
 * (#1052). It says so, and offers the two ways on: send that message again,
 * or skip it. Either answer is the same as answering in another tab: it names
 * the failure it answers, and the hub refuses it once that failure is gone.
 * While the message box holds its copy, the box's Send is the way to send it
 * again: the line points there and offers only Skip.
 * The hold is announced once, when it starts; its count changing afterwards
 * is not news. A busy answer stays focusable rather than disabled, so the
 * button pressed keeps focus when the computer refuses it.
 *
 * Render it keyed by its session and the hold's token, so each hold has
 * buttons of its own. When the line goes away while holding focus, it says
 * so, so focus can be put somewhere instead of falling to the page.
 */
export function QueueHoldLine({ hold, quote, disabled, skipAvailable, inBox, hidden, onResolve, onFocusLost }: {
  hold: QueueHold
  /** Out of sight while the on-screen keyboard is open. */
  hidden?: boolean
  /** The start of the held message, which names it. */
  quote?: string
  disabled: boolean
  /** Skip needs a computer that knows it; an older one only offers Send again. */
  skipAvailable: boolean
  /** The message box holds its copy, whose Send sends it again. */
  inBox?: boolean
  onResolve: (action: QueueHoldAction) => void
  onFocusLost?: () => void
}) {
  const id = useId()
  const reason = queueHoldReason(hold, quote, inBox)
  const parts = queueHoldReasonParts(hold, quote, inBox)
  const root = useRef<HTMLDivElement>(null)
  const focusLost = useRef(onFocusLost)
  focusLost.current = onFocusLost
  const skip = useRef<HTMLButtonElement>(null)
  const sendAgainLeft = useCallback(() => {
    if (skip.current) skip.current.focus()
    else focusLost.current?.()
  }, [])
  // A layout cleanup runs before the line leaves the document, while its
  // button may still have focus.
  useLayoutEffect(() => {
    const line = root.current
    const stopKeepingFocus = line ? keepStatusRowFocus(line) : undefined
    return () => {
      stopKeepingFocus?.()
      if (line?.contains(document.activeElement)) focusLost.current?.()
    }
  }, [])
  // A held Enter or Space would otherwise answer once per repeat.
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
  }
  const answer = (action: QueueHoldAction) => () => {
    if (!disabled) onResolve(action)
  }
  const [announcement, setAnnouncement] = useState('')
  const announced = useRef<string | undefined>(undefined)
  // Only a new hold is announced, with the reason it started with; a later
  // count is not news. It counts as announced only once the timer fires, so a
  // cancelled first run (StrictMode, a quick re-render) still announces it.
  useEffect(() => {
    if (announced.current === hold.acknowledges) return
    setAnnouncement('')
    const timer = window.setTimeout(() => {
      announced.current = hold.acknowledges
      setAnnouncement(reason)
    }, 100)
    return () => window.clearTimeout(timer)
  }, [hold.acknowledges, reason])
  // The announcement sits beside the line, not in it: the line waits while
  // the on-screen keyboard is open, and the news does not.
  return (
    <>
    <div aria-label="Queue on hold" className="queued-edit-banner queue-hold" hidden={hidden} ref={root} role="group">
      {/* The quote is isolated, so right-to-left text in it cannot move the
          quote marks or the comma around it. */}
      <span>{parts.before}{parts.quote !== undefined ? <bdi className="queue-hold__quote">{parts.quote}</bdi> : null}{parts.after} <span id={`${id}-consequences`}>{queueHoldConsequences(hold, { skip: skipAvailable, inBox })}</span></span>
      <div className="queue-hold__actions">
        {inBox ? null : (
          <SendAgain
            describedBy={`${id}-consequences`}
            disabled={disabled}
            onClick={answer('send')}
            onKeyDown={keyDown}
            onLeaveWithFocus={sendAgainLeft}
          />
        )}
        {skipAvailable ? (
          <button
            ref={skip}
            aria-describedby={`${id}-consequences`}
            aria-disabled={disabled || undefined}
            className="queued-edit-banner__save"
            onClick={answer('skip')}
            onKeyDown={keyDown}
            type="button"
          >
            Skip it
          </button>
        ) : null}
      </div>
    </div>
    <span aria-live="polite" className="visually-hidden" data-testid="queue-hold-announcement" role="status">
      {announcement}
    </span>
    </>
  )
}

/**
 * Send again leaves while the line stays, when the message box takes the
 * copy. A layout cleanup runs before its button leaves the document, so focus
 * it held goes on to Skip rather than falling to the page.
 */
function SendAgain({ describedBy, disabled, onClick, onKeyDown, onLeaveWithFocus }: {
  describedBy: string
  disabled: boolean
  onClick: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  onLeaveWithFocus: () => void
}) {
  const button = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const own = button.current
    return () => {
      if (own && own === document.activeElement) onLeaveWithFocus()
    }
  }, [onLeaveWithFocus])
  return (
    <button
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      className="queued-edit-banner__save"
      onClick={onClick}
      onKeyDown={onKeyDown}
      ref={button}
      type="button"
    >
      Send again
    </button>
  )
}

interface WaitLineAction { text: string, disabled: boolean, onClick: () => void }

/**
 * Copilot holds the hub's own delivery by itself (#1127): said in the held
 * queue's place and size, with nothing to answer. Announced once per reason,
 * beside the line, as the held queue is. A queue a Stop holds (#1170) also
 * offers to send it; busy, its button stays focusable.
 */
export function DeliveryWaitLine({ reason, hidden, label = 'Message held', action, other }: {
  reason: string
  hidden?: boolean
  label?: string
  action?: WaitLineAction & { onFocusLost?: () => void }
  other?: WaitLineAction
}) {
  const root = useRef<HTMLDivElement>(null)
  const focusLost = useRef(action?.onFocusLost)
  useLayoutEffect(() => {
    focusLost.current = action?.onFocusLost
  })
  const actionable = Boolean(action)
  useLayoutEffect(() => {
    const line = root.current
    const stopKeepingFocus = line && actionable ? keepStatusRowFocus(line) : undefined
    return () => {
      stopKeepingFocus?.()
      if (line?.contains(document.activeElement)) focusLost.current?.()
    }
  }, [actionable])
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(reason), 100)
    return () => window.clearTimeout(timer)
  }, [reason])
  return (
    <>
      <div aria-label={label} className="queued-edit-banner queue-hold" hidden={hidden} ref={root} role="group">
        <span>{reason}</span>
        {action ? (
          <div className="queue-hold__actions">
            {[action, ...(other ? [other] : [])].map(({ text, disabled, onClick }) => (
              <button
                aria-disabled={disabled || undefined}
                className="queued-edit-banner__save"
                key={text}
                onClick={() => { if (!disabled) onClick() }}
                onKeyDown={(event) => {
                  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
                }}
                type="button"
              >
                {text}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <span aria-live="polite" className="visually-hidden" role="status">{announcement}</span>
    </>
  )
}
