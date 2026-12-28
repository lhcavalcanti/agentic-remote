import { CircleAlert, WifiOff } from 'lucide-react'
import { type RefObject, useEffect, useRef } from 'react'
import { type ConnectionCause, connectionMessage } from './connection-cause'

/**
 * When a notice goes away with focus on its button, focus goes to the dialog it
 * sat in, otherwise to `refocus` (the place the queue's hold line sends it).
 */
export function useRefocusWhenGone(ref: RefObject<HTMLElement | null>, refocus?: () => void) {
  const refocusRef = useRef(refocus)
  refocusRef.current = refocus
  useEffect(() => {
    const notice = ref.current
    const dialog = notice?.closest<HTMLElement>('[role="dialog"], [role="main"]')
    let focused = false
    const track = () => { focused = Boolean(notice?.contains(document.activeElement)) }
    notice?.addEventListener('focusin', track)
    return () => {
      notice?.removeEventListener('focusin', track)
      // Focus the user moved elsewhere stays there.
      if (!focused || (document.activeElement && document.activeElement !== document.body)) return
      if (dialog?.isConnected) dialog.focus({ preventScroll: true })
      else refocusRef.current?.()
    }
  }, [ref])
}

/**
 * Why live updates are waiting for the hub, in the bottom notices row. It goes
 * away when the event socket is back.
 */
export function ConnectionNotice({ cause, onRetry, onFocusLost }: {
  cause: ConnectionCause
  onRetry: () => void
  onFocusLost: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useRefocusWhenGone(ref, onFocusLost)
  const { title, detail } = connectionMessage(cause)
  const Icon = cause.kind === 'offline' ? WifiOff : CircleAlert
  return (
    <div className="update-toast" ref={ref} role="status">
      <Icon aria-hidden="true" className="update-toast__icon" size={16} />
      <span><strong>{title}</strong>{detail ? ` ${detail}` : null}</span>
      {cause.kind === 'live-updates' ? (
        <button className="primary-button" onClick={onRetry} type="button">Try again</button>
      ) : null}
    </div>
  )
}
