/** Focuses the open session's Session actions button, the place focus goes back to when its own place is gone. */
export function focusSessionActions(): void {
  sessionActionsButton()?.focus({ preventScroll: true })
}

export function sessionActionsButton(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.conversation-header .session-actions > button')
}

/**
 * In a short v2 window a fork strip, a held queue's line or the notices' bar
 * hides the status row (ui/v2/composer.css), so focus in it (its Tasks
 * button) moves to Session actions first: as the element appears in a short
 * window, and as the window becomes short, whose change event comes before
 * the new styles apply.
 * Returns the cleanup.
 */
export function keepStatusRowFocus(element: HTMLElement): (() => void) | undefined {
  const conversation = element.closest('.conversation')
  if (!conversation) return undefined
  const short = typeof window.matchMedia === 'function' ? window.matchMedia('(max-height: 420px)') : undefined
  const keepFocusVisible = () => {
    const active = document.activeElement
    const row = conversation.querySelector(':scope > :is(.phone-statusline, .web-statusline)')
    if (short?.matches && document.documentElement.dataset.ui === 'v2' &&
      !element.closest('.app-shell--keyboard-open') && active && row?.contains(active)) focusSessionActions()
  }
  keepFocusVisible()
  short?.addEventListener('change', keepFocusVisible)
  return () => short?.removeEventListener('change', keepFocusVisible)
}
