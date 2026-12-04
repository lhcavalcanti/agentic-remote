import { useEffect, useRef, type MouseEvent, type RefObject } from 'react'
import type { LiveDictationStatus } from './use-live-dictation'

/**
 * Keeps a desktop keyboard in the message box around live dictation, since
 * Enter there stops it and sends. A click that starts dictation hands the
 * keyboard to the box once listening begins -- not before, so a start that
 * falls back to recording leaves it alone -- and a click on Stop leaves it
 * there. A key press on the microphone keeps focus on it, so pressing again
 * stops, and a phone's keyboard stays down.
 */
export function useDictationKeyboard(
  status: LiveDictationStatus,
  messageBox: RefObject<HTMLTextAreaElement | null>,
  phone: boolean,
) {
  const handOverRef = useRef(false)
  useEffect(() => {
    if (status === 'idle') handOverRef.current = false
    if (status !== 'listening' || !handOverRef.current) return
    handOverRef.current = false
    messageBox.current?.focus({ preventScroll: true })
  }, [status, messageBox])
  return {
    /** For the microphone's click that starts dictation; a key press has no click count. */
    starting(event: MouseEvent) {
      handOverRef.current = event.detail > 0 && !phone
    },
    /** For the microphone's mousedown, which would otherwise move the keyboard to it. */
    onMouseDown(event: MouseEvent) {
      if (status !== 'idle' && !phone) event.preventDefault()
    },
  }
}
