import { Check, CircleAlert, WifiOff } from 'lucide-react'
import { type ConnectionCause, connectionMessage } from './connection-cause'
import type { ConnectionNoticeView } from './connection-notices'
import type { HubAccessRefusal } from './hub-sign-in'

const refusalCauses: Record<HubAccessRefusal, ConnectionCause> = {
  'sign-in': { kind: 'sign-in' },
  address: { kind: 'address-refused' },
  account: { kind: 'account-refused' },
}

/**
 * The one notice shown while every request to the hub is turned away: an
 * expired sign-in or a 403. It floats above every pane, since any of them can
 * hide or cover the others, except while a modal is open: that keeps focus
 * inside itself, so it carries the notice instead.
 */
export function HubAccessNotice({ placement, refusal }: {
  placement: 'floating' | 'inline'
  refusal: HubAccessRefusal
}) {
  const { title, detail } = connectionMessage(refusalCauses[refusal])
  return (
    <div className={`error-banner sign-in-notice sign-in-notice--${placement}`} role="alert">
      <span><strong>{title}</strong> {detail}</span>
      {/* A navigation, which the gateway's login can answer and a fetch cannot. */}
      {refusal === 'sign-in' ? <a className="error-banner__retry" href="/">Sign in</a> : null}
    </div>
  )
}

/** Why the page is waiting for the hub, in the bottom notices row; it says "Reconnected." once after. */
export function ConnectionWaitNotice({ notice, onRetry }: {
  notice: ConnectionNoticeView
  onRetry: () => void
}) {
  if (notice.kind === 'reconnected') {
    return (
      <div className="update-toast connection-notice" role="status">
        <Check aria-hidden="true" className="update-toast__icon" size={16} />
        <span>Reconnected.</span>
      </div>
    )
  }
  const { cause } = notice
  const { title, detail } = connectionMessage(cause)
  const Icon = cause.kind === 'offline' ? WifiOff : CircleAlert
  return (
    <div className="update-toast connection-notice" role="status">
      <Icon aria-hidden="true" className="update-toast__icon" size={16} />
      <span><strong>{title}</strong>{detail ? ` ${detail}` : null}</span>
      {cause.kind === 'failed' ? (
        <button className="primary-button" onClick={onRetry} type="button">Try again</button>
      ) : null}
    </div>
  )
}
