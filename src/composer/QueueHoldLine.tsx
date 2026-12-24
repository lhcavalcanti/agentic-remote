import { useEffect, useId, useRef, useState } from 'react'
import type { QueueHold, QueueHoldAction } from '../../shared/contracts'
import { queueHoldInstruction, queueHoldReason, queueHoldSendDescription } from '../queue-hold'

/**
 * The queue waits behind a message that may not have arrived or was not sent
 * (#1052). It says so, and offers the two ways on: send that message again,
 * or skip it. The hold is announced once, when it starts; its count changing
 * afterwards is not news.
 */
export function QueueHoldLine({ hold, disabled, onResolve }: {
  hold: QueueHold
  disabled: boolean
  onResolve: (action: QueueHoldAction) => void
}) {
  const id = useId()
  const reason = queueHoldReason(hold)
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
          className="queued-edit-banner__save"
          disabled={disabled}
          onClick={() => onResolve('send')}
          title={queueHoldSendDescription(hold)}
          type="button"
        >
          Send again
        </button>
        <button
          className="queued-edit-banner__save"
          disabled={disabled}
          onClick={() => onResolve('skip')}
          type="button"
        >
          Skip it
        </button>
      </div>
      <span className="visually-hidden" id={`${id}-send`}>{queueHoldSendDescription(hold)}</span>
      <span aria-live="polite" className="visually-hidden" data-testid="queue-hold-announcement" role="status">
        {announcement}
      </span>
    </div>
  )
}
