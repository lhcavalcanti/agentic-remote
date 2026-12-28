import { Settings, X } from 'lucide-react'

/**
 * A setting the hub refused or another device changed first: in the app's
 * notices bar, or in a dialog that saves settings (classic App settings, Status
 * line), which the bar waits behind.
 */
export function SettingsNotice({ className = '', message, onDismiss }: {
  className?: string
  message: string
  onDismiss: () => void
}) {
  return (
    <div className={`update-toast settings-toast ${className}`} role="status">
      <Settings aria-hidden="true" className="update-toast__icon" size={16} />
      <span>{message}</span>
      <button
        aria-label="Dismiss settings notice"
        className="update-toast__dismiss"
        onClick={(event) => {
          // In a dialog the button goes with the notice; the dialog keeps the focus.
          event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true })
          onDismiss()
        }}
        type="button"
      >
        <X size={16} />
      </button>
    </div>
  )
}
