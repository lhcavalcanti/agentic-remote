import { flushSync } from 'react-dom'

/**
 * Runs a change to the draft the box shows, and leaves the caret where it is,
 * or at `caret`, since a new value moves it to the end. Done at once: a frame
 * later the reader has typed on. It takes no focus.
 */
export function keepingCaret(box: HTMLTextAreaElement, change: () => void, caret?: number): void {
  const { selectionStart, selectionEnd, scrollTop } = box
  flushSync(change)
  box.setSelectionRange(caret ?? selectionStart, caret ?? selectionEnd)
  box.scrollTop = scrollTop
}

/**
 * Waits while an input method composes a word in the box, as the composer
 * marks it: a value set before the word is done makes it write the word twice.
 * Not for ever, since some Android keyboards compose the last word until the
 * box loses focus, and Send waits for this.
 */
export async function compositionOver(box: HTMLTextAreaElement | null): Promise<void> {
  const deadline = Date.now() + 5_000
  while (box?.dataset.composing && document.activeElement === box && Date.now() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 50))
  }
}
