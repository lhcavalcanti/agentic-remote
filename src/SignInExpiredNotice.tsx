import { LogIn } from 'lucide-react'
import { useRef } from 'react'
import { useRefocusWhenGone } from './ConnectionNotice'

/**
 * The one notice shown while the hub's sign-in gateway turns this browser away:
 * the first entry of the bottom notices row, except while a modal is open,
 * which keeps focus inside itself and so carries the notice instead.
 */
export function SignInExpiredNotice({ onFocusLost }: { onFocusLost?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useRefocusWhenGone(ref, onFocusLost)
  return (
    <div className="update-toast sign-in-notice" ref={ref} role="alert">
      <LogIn aria-hidden="true" className="update-toast__icon" size={16} />
      <span><strong>Your sign-in expired.</strong> Drafts stay on this device.</span>
      {/* A navigation, which the gateway's login can answer and a fetch cannot. */}
      <a className="primary-button" href="/">Sign in</a>
    </div>
  )
}
