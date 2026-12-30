/** A scroll this soon after the reader's last input, or after the scroll before it, is still theirs: momentum. */
const READER_SCROLL_GAP_MS = 250
/** What grows in the box this soon after a button in it is pressed is what the button opened. */
const BUTTON_OPENS_MS = 250
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])

export interface ScrollBoxWatch {
  /** Whether the reader is scrolling now, by wheel, touch, key or scrollbar. */
  readerScrolling(): boolean
  /**
   * Whether a scroll is the browser's own, made as it laid the box out again
   * since its end was put in view at `top`: the box has a width `onLayout` has
   * not run for yet, or the view is past where the end then was, where no
   * reader could have gone. At another height alone it moves only to the end.
   */
  movedByLayout(top: number): boolean
  stop(): void
}

/**
 * Watches a conversation's scroll box, so following its end needs no list of
 * what can move it: `onLayout` runs, before the browser paints, whenever the
 * box or anything directly in it changes size, except when the reader opens
 * something in it with a button: that stays under the pointer.
 *
 * The browser also scrolls the box by itself when it lays it out again, and
 * that scroll event looks like the reader's. `movedByLayout` tells them apart.
 */
export function watchScrollBox(box: HTMLElement, onLayout: () => void): ScrollBoxWatch {
  let lastInput = -Infinity
  let lastButton = -Infinity
  const scrolling = () => performance.now() - lastInput < READER_SCROLL_GAP_MS
  const input = () => { lastInput = performance.now() }
  const clicked = (event: Event) => {
    if (event.target instanceof Element && event.target.closest('button, summary')) lastButton = performance.now()
  }
  const scrolled = () => { if (scrolling()) input() }
  const key = (event: KeyboardEvent) => {
    const typing = event.target instanceof Element &&
      event.target.closest('input, textarea, select, button, [contenteditable="true"]')
    if (SCROLL_KEYS.has(event.key) && !typing) input()
  }
  // Only the scrollbar lies past the client width: a press on a link or a tool isn't a scroll.
  const press = (event: PointerEvent) => {
    if (event.target === box && event.offsetX >= box.clientWidth) input()
  }
  box.addEventListener('wheel', input, { passive: true })
  box.addEventListener('touchmove', input, { passive: true })
  box.addEventListener('pointerdown', press)
  box.addEventListener('click', clicked, true)
  box.addEventListener('scroll', scrolled, { passive: true })
  window.addEventListener('keydown', key, true)

  let sizes: ResizeObserver | undefined
  let children: MutationObserver | undefined
  let width = box.clientWidth
  let outer = `${box.offsetWidth}x${box.offsetHeight}`
  if (typeof ResizeObserver === 'function') {
    sizes = new ResizeObserver(() => {
      const size = `${box.offsetWidth}x${box.offsetHeight}`
      const opened = size === outer && performance.now() - lastButton < BUTTON_OPENS_MS
      width = box.clientWidth
      outer = size
      if (!opened) onLayout()
    })
    const observe = () => {
      sizes!.disconnect()
      for (const element of [box, ...box.children]) sizes!.observe(element, { box: 'border-box' })
    }
    observe()
    children = new MutationObserver(observe)
    children.observe(box, { childList: true })
  }

  return {
    readerScrolling: scrolling,
    movedByLayout: (top) => Boolean(sizes) && !scrolling() && (box.clientWidth !== width || box.scrollTop > top),
    stop() {
      sizes?.disconnect()
      children?.disconnect()
      box.removeEventListener('wheel', input)
      box.removeEventListener('touchmove', input)
      box.removeEventListener('pointerdown', press)
      box.removeEventListener('click', clicked, true)
      box.removeEventListener('scroll', scrolled)
      window.removeEventListener('keydown', key, true)
    },
  }
}
