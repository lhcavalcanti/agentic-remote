import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { keepStatusRowFocus } from '../session-actions-focus'
import type { QueueHold, QueueHoldAction } from '../../shared/contracts'
import { queueHoldConsequences, queueHoldOwnSendNews, queueHoldReason, queueHoldReasonParts } from '../queue-hold'

/**
 * The queue waits behind a message that may not have arrived or was not sent
 * (#1052). It says so, and offers the two ways on: send that message again,
 * or skip it. The hold is announced once, when it starts; its count changing
 * afterwards is not news. A busy answer stays focusable rather than disabled,
 * so the button pressed keeps focus when the computer refuses it.
 *
 * Render it keyed by its session and the hold's token: each hold then has
 * buttons of its own, and focus or a held key on one hold does not carry over
 * to the next. A tap is the parent's to check: it is hit-tested where it ends,
 * so `onResolve` is called for every click and the parent decides whether the
 * press began on this hold. When the line goes away while holding focus, it
 * says so, so focus can be put somewhere instead of falling to the page.
 */
export function QueueHoldLine({ hold, quote, disabled, onResolve, onFocusLost, ownSend, ownSendAnnounced }: {
  hold: QueueHold
  /** The start of the held message, which names it (#1052). */
  quote?: string
  disabled: boolean
  /** fromKey: the click came from a key (detail 0), not a pointer.
   *  pointerId: the click's own pointer, where the browser gives one. */
  onResolve: (action: QueueHoldAction, fromKey: boolean, pointerId?: number) => void
  onFocusLost?: () => void
  /** This tab's latest send that came back held, and the hold it named;
   *  each new one is said once, and only over that hold. */
  ownSend?: { id: number, count: number, acknowledges: string }
  /** The last own send said, kept by the parent so it outlives this keyed
   *  line: a send that brings the line with it is still news. */
  ownSendAnnounced?: { current: number | undefined }
}) {
  const id = useId()
  const reason = queueHoldReason(hold, quote)
  const parts = queueHoldReasonParts(hold, quote)
  const root = useRef<HTMLDivElement>(null)
  const focusLost = useRef(onFocusLost)
  focusLost.current = onFocusLost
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
  const answer = (action: QueueHoldAction) => (event: MouseEvent<HTMLButtonElement>) => {
    const native = event.nativeEvent
    onResolve(action, event.detail === 0, typeof PointerEvent !== 'undefined' && native instanceof PointerEvent ? native.pointerId : undefined)
  }
  const [announcement, setAnnouncement] = useState('')
  const announced = useRef<string | undefined>(undefined)
  const ownAnnouncedHere = useRef(ownSend?.id)
  const ownAnnounced = ownSendAnnounced ?? ownAnnouncedHere
  // Only a new hold is announced, with the reason it started with; a later
  // count is not news. It counts as announced only once the timer fires, so a
  // cancelled first run (StrictMode, a quick re-render) still announces it.
  // When this tab's own send is what brought the hold, that send is said
  // instead.
  useEffect(() => {
    if (announced.current === hold.acknowledges) return
    if (ownSend && ownSend.acknowledges === hold.acknowledges && ownAnnounced.current !== ownSend.id) return
    setAnnouncement('')
    const timer = window.setTimeout(() => {
      announced.current = hold.acknowledges
      setAnnouncement(reason)
    }, 100)
    return () => window.clearTimeout(timer)
  }, [hold.acknowledges, reason, ownSend, ownAnnounced])
  // A send of this tab's that came back held is said once, politely; one
  // already said, or there when the composer appeared, is not news, and
  // neither is a count someone else changed. News about another hold than
  // the one showing is old, and is dropped.
  useEffect(() => {
    if (!ownSend || ownSend.acknowledges !== hold.acknowledges || ownAnnounced.current === ownSend.id) return
    setAnnouncement('')
    const timer = window.setTimeout(() => {
      ownAnnounced.current = ownSend.id
      announced.current = hold.acknowledges
      setAnnouncement(queueHoldOwnSendNews(ownSend.count))
    }, 100)
    return () => window.clearTimeout(timer)
  }, [ownSend, hold.acknowledges, ownAnnounced])
  // The announcement sits beside the line, not in it: the line waits while
  // the on-screen keyboard is open, and the news does not.
  return (
    <>
    <div aria-label="Queue on hold" className="queued-edit-banner queue-hold" ref={root} role="group">
      {/* The quote is isolated, so right-to-left text in it cannot move the
          quote marks or the comma around it. */}
      <span>{parts.before}{parts.quote !== undefined ? <bdi className="queue-hold__quote">{parts.quote}</bdi> : null}{parts.after} <span id={`${id}-consequences`}>{queueHoldConsequences(hold)}</span></span>
      <div className="queue-hold__actions">
        <button
          aria-describedby={`${id}-consequences`}
          aria-disabled={disabled || undefined}
          className="queued-edit-banner__save"
          onClick={answer('send')}
          onKeyDown={keyDown}
          type="button"
        >
          Send again
        </button>
        <button
          aria-describedby={`${id}-consequences`}
          aria-disabled={disabled || undefined}
          className="queued-edit-banner__save"
          onClick={answer('skip')}
          onKeyDown={keyDown}
          type="button"
        >
          Skip it
        </button>
      </div>
    </div>
    <span aria-live="polite" className="visually-hidden" data-testid="queue-hold-announcement" role="status">
      {announcement}
    </span>
    </>
  )
}
