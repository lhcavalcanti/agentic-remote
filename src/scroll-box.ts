/** A scroll this soon after the reader's last move up, or after the scroll before it, is still theirs: momentum. */
const READER_SCROLL_GAP_MS = 250
/** A row that starts to change size this soon after a button in it is pressed does so because of the button. */
const BUTTON_OPENS_MS = 250
const ROW = '.message-stack > *, .timeline > *, .manager-transcript > *'
const UP_KEYS = new Set(['ArrowUp', 'PageUp', 'Home'])

export interface ScrollBoxWatch {
  /** Whether the reader is scrolling up now, by wheel, touch, key or scrollbar: nothing else leaves the end. */
  readerScrollingUp(): boolean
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
 * box or anything directly in it changes size, except while the message or
 * card that changed is the one the reader has just opened something in, until
 * they click elsewhere: what they opened stays under the pointer.
 *
 * The browser also scrolls the box by itself when it lays it out again, and
 * that scroll event looks like the reader's. `movedByLayout` tells them apart.
 */
export function watchScrollBox(box: HTMLElement, onLayout: () => void): ScrollBoxWatch {
  let lastUp = -Infinity
  let pressed: { row: HTMLElement; height: number; at: number; opened?: boolean } | undefined
  let touchY = 0
  const scrollingUp = () => performance.now() - lastUp < READER_SCROLL_GAP_MS
  const move = (up: boolean) => { lastUp = up ? performance.now() : -Infinity }
  const wheel = (event: WheelEvent) => { if (event.deltaY) move(event.deltaY < 0) }
  const touch = (event: TouchEvent) => {
    const y = event.touches[0]?.clientY ?? touchY
    if (event.type === 'touchmove' && y !== touchY) move(y > touchY)
    touchY = y
  }
  const clicked = (event: Event) => {
    const row = event.target instanceof Element && event.target.closest('button, summary')?.closest<HTMLElement>(ROW)
    pressed = row ? { row, height: row.offsetHeight, at: performance.now() } : undefined
  }
  const scrolled = () => { if (scrollingUp()) move(true) }
  const key = (event: KeyboardEvent) => {
    const typing = event.target instanceof Element &&
      event.target.closest('input, textarea, select, button, [contenteditable="true"]')
    if ((UP_KEYS.has(event.key) || (event.key === ' ' && event.shiftKey)) && !typing) move(true)
  }
  // Only the scrollbar lies past the client width: a press on a link or a tool isn't a scroll.
  const press = (event: PointerEvent) => {
    if (event.target === box && event.offsetX >= box.clientWidth) move(true)
  }
  box.addEventListener('wheel', wheel, { passive: true })
  box.addEventListener('touchstart', touch, { passive: true })
  box.addEventListener('touchmove', touch, { passive: true })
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
      const height = pressed?.row.offsetHeight
      const opening = pressed && size === outer && height !== pressed.height &&
        (pressed.opened || performance.now() - pressed.at < BUTTON_OPENS_MS)
      if (pressed && opening) pressed = { ...pressed, height: height!, opened: true }
      width = box.clientWidth
      outer = size
      if (!opening) onLayout()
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
    readerScrollingUp: scrollingUp,
    movedByLayout: (top) => Boolean(sizes) && !scrollingUp() && (box.clientWidth !== width || box.scrollTop > top),
    stop() {
      sizes?.disconnect()
      children?.disconnect()
      box.removeEventListener('wheel', wheel)
      box.removeEventListener('touchstart', touch)
      box.removeEventListener('touchmove', touch)
      box.removeEventListener('pointerdown', press)
      box.removeEventListener('click', clicked, true)
      box.removeEventListener('scroll', scrolled)
      window.removeEventListener('keydown', key, true)
    },
  }
}
