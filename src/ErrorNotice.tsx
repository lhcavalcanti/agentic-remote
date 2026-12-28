import { CircleAlert, X } from 'lucide-react'
import { type ReactNode, useRef } from 'react'
import { useRefocusWhenGone } from './ConnectionNotice'

/** A failure in the bottom notices row: what failed, and its one action or a Dismiss named `label`. */
export function ErrorNotice({ action, children, label, onDismiss, onFocusLost }: {
  action?: ReactNode
  children: ReactNode
  label?: string
  onDismiss?: () => void
  onFocusLost?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useRefocusWhenGone(ref, onFocusLost)
  return (
    <div className="update-toast update-toast--error" ref={ref} role="alert">
      <CircleAlert aria-hidden="true" className="update-toast__icon" size={16} />
      <span>{children}</span>
      {action ?? (
        <button aria-label={label} className="update-toast__dismiss" onClick={onDismiss} type="button">
          <X size={16} />
        </button>
      )}
    </div>
  )
}
