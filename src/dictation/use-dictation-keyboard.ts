import { useEffect, useRef, type MouseEvent, type RefObject } from 'react'
import type { LiveDictationStatus } from './use-live-dictation'

/**
 * Keeps a desktop keyboard in the message box around live dictation, since
 * Enter there stops it and sends. A click that starts dictation hands the
 * keyboard to the box once listening begins -- not before, so a start that
 * falls back to recording leaves it alone, and not if it was moved elsewhere
 * meanwhile -- and a click on Stop leaves it there. A key press on the
 * microphone keeps focus on it, so pressing again stops, and a phone's
 * keyboard stays down.
 */
export function useDictationKeyboard(
  status: LiveDictationStatus,
  messageBox: RefObject<HTMLTextAreaElement | null>,
  phone: boolean,
) {
  // The microphone a click started dictation from, until listening begins.
  const handOverRef = useRef<Element | undefined>(undefined)
  useEffect(() => {
    if (status === 'idle') handOverRef.current = undefined
    if (status !== 'listening' || !handOverRef.current) return
    const microphone = handOverRef.current
    handOverRef.current = undefined
    // Where the click left the keyboard: on the microphone, or nowhere where
    // a browser does not focus clicked buttons.
    const active = document.activeElement
    if (active && active !== document.body && active !== microphone) return
    messageBox.current?.focus({ preventScroll: true })
  }, [status, messageBox])
  return {
    /** For the microphone's click that starts dictation; a key press has no click count. */
    starting(event: MouseEvent) {
      handOverRef.current = event.detail > 0 && !phone ? event.currentTarget : undefined
    },
    /** For the microphone's mousedown, which would otherwise move the keyboard to it. */
    onMouseDown(event: MouseEvent) {
      if (status !== 'idle' && !phone) event.preventDefault()
    },
  }
}
