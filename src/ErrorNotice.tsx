import { CircleAlert } from 'lucide-react'
import { type ReactNode, useRef } from 'react'
import { useRefocusWhenGone } from './ConnectionNotice'

/** A failure in the bottom notices row: what failed, and its one action. */
export function ErrorNotice({ action, children, onFocusLost }: {
  action: ReactNode
  children: ReactNode
  onFocusLost: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useRefocusWhenGone(ref, onFocusLost)
  return (
    <div className="update-toast update-toast--error" ref={ref} role="alert">
      <CircleAlert aria-hidden="true" className="update-toast__icon" size={16} />
      <span>{children}</span>
      {action}
    </div>
  )
}
