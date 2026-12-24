/** Focuses the open session's Session actions button, the place focus goes back to when its own place is gone. */
export function focusSessionActions(): void {
  sessionActionsButton()?.focus({ preventScroll: true })
}

export function sessionActionsButton(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.conversation-header .session-actions > button')
}
