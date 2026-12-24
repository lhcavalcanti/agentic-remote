import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { QueueHold, QueueHoldAction } from '../../shared/contracts'
import { queueHoldInstruction, queueHoldReason, queueHoldSendDescription, queueHoldSkipDescription } from '../queue-hold'

/**
 * The queue waits behind a message that may not have arrived or was not sent
 * (#1052). It says so, and offers the two ways on: send that message again,
 * or skip it. The hold is announced once, when it starts; its count changing
 * afterwards is not news. A busy answer stays focusable rather than disabled,
 * so the button pressed keeps focus when the computer refuses it. A held key
 * never answers: the next hold reuses these buttons, so only a new press does.
 */
export function QueueHoldLine({ hold, disabled, onResolve }: {
  hold: QueueHold
  disabled: boolean
  onResolve: (action: QueueHoldAction) => void
}) {
  const id = useId()
  const reason = queueHoldReason(hold)
  const heldKey = useRef(false)
  // Only the keys that press a button are held back; a held Tab still moves on.
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    heldKey.current = event.repeat && (event.key === 'Enter' || event.key === ' ')
    if (heldKey.current) event.preventDefault()
  }
  const answer = (action: QueueHoldAction) => (event: MouseEvent<HTMLButtonElement>) => {
    // A keyboard click (detail 0) from a repeating key is not a decision.
    if (event.detail === 0 && heldKey.current) return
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
  return (
    <div aria-label="Queue on hold" className="queued-edit-banner queue-hold" role="group">
      <span>{reason} {queueHoldInstruction}</span>
      <div className="queue-hold__actions">
        <button
          aria-describedby={`${id}-send`}
          aria-disabled={disabled || undefined}
          className="queued-edit-banner__save"
          onClick={answer('send')}
          onKeyDown={keyDown}
          onKeyUp={() => { heldKey.current = false }}
          title={queueHoldSendDescription(hold)}
          type="button"
        >
          Send again
        </button>
        <button
          aria-describedby={`${id}-skip`}
          aria-disabled={disabled || undefined}
          className="queued-edit-banner__save"
          onClick={answer('skip')}
          onKeyDown={keyDown}
          onKeyUp={() => { heldKey.current = false }}
          title={queueHoldSkipDescription(hold)}
          type="button"
        >
          Skip it
        </button>
      </div>
      <span className="visually-hidden" id={`${id}-send`}>{queueHoldSendDescription(hold)}</span>
      <span className="visually-hidden" id={`${id}-skip`}>{queueHoldSkipDescription(hold)}</span>
      <span aria-live="polite" className="visually-hidden" data-testid="queue-hold-announcement" role="status">
        {announcement}
      </span>
    </div>
  )
}
