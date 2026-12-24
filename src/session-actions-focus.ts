/** Focuses the open session's Session actions button, the place focus goes back to when its own place is gone. */
export function focusSessionActions(): void {
  document.querySelector<HTMLElement>('.conversation-header .session-actions > button')?.focus({ preventScroll: true })
}
