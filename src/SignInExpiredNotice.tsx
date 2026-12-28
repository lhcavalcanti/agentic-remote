import { useRef } from 'react'
import { useRefocusWhenGone } from './ConnectionNotice'

/**
 * The one notice shown while the hub's sign-in gateway turns this browser away.
 * It floats above every pane, since any of them can hide or cover the others,
 * except while a modal is open: that keeps focus inside itself, so it carries
 * the notice instead.
 */
export function SignInExpiredNotice({ placement, onFocusLost }: {
  placement: 'floating' | 'inline'
  onFocusLost?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useRefocusWhenGone(ref, onFocusLost)
  return (
    <div className={`error-banner sign-in-notice sign-in-notice--${placement}`} ref={ref} role="alert">
      <span><strong>Your sign-in expired.</strong> Drafts stay on this device.</span>
      {/* A navigation, which the gateway's login can answer and a fetch cannot. */}
      <a className="error-banner__retry" href="/">Sign in</a>
    </div>
  )
}
