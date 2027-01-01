/** A scroll this soon after the reader's last move, or after the scroll before it, is still theirs: momentum. */
const READER_SCROLL_GAP_MS = 250
const ROW = '.message-stack > *, .timeline > *, .manager-transcript > *'
/** More than can leave at once, as tools at the end fold or its activity goes. */
const TAIL_ROWS = 12
const UP_KEYS = new Set(['ArrowUp', 'PageUp', 'Home'])
const DOWN_KEYS = new Set(['ArrowDown', 'PageDown', 'End', ' '])

export interface ScrollBoxWatch {
  /** Whether the reader is scrolling now, up or down. */
  readerScrolling(): boolean
  /** Whether the reader is scrolling up now, by wheel, touch, key or scrollbar: nothing else leaves the end. */
  readerScrollingUp(): boolean
  /**
   * Whether putting the end in view must wait, as it would pull back a reader
   * who is scrolling up. `onLayout` then runs once they stop.
   */
  waitsForReader(): boolean
  /** Forgets what the reader was doing, as the box now shows something else. */
  startOver(): void
  /**
   * Whether a scroll is the browser's own, made as it laid the box out again
   * since its end was put in view at `top`: the box has a width `onLayout` has
   * not run for yet, or the view is past where the end then was, where no
   * reader could have gone unless they opened something there. Above that, it
   * is the browser's if the last rows then are at the view's end: as the oldest
   * ones leave, it moves the view to the end of that moment, and what comes next
   * is below it. At another height of the box alone it moves only to the end.
   */
  movedByLayout(top: number): boolean
  /** Says that the reader is at the box's end now, or near enough to follow it. */
  endInView(): void
  /** Whether the view stays where the reader opened something, rather than at the end. */
  holdsOpened(): boolean
  stop(): void
}

/**
 * Puts the end of a conversation's scroll box in view, which was last at `was`.
 *
 * As what is in view gets shorter, the browser moves the view up to the new
 * end. It goes back down by as much once there is room, unless something else
 * has moved the view since. So the app does, also where it is at the end.
 */
export function scrollToEnd(box: HTMLElement, was = 0): void {
  if (box.scrollTop < was) box.scrollTop -= 1
  box.scrollTop = box.scrollHeight
}

/**
 * Watches a conversation's scroll box, so following its end needs no list of
 * what can move it: `onLayout` runs, before the browser paints, whenever the
 * box or anything directly in it changes size, except while the message or
 * card that changed is the one a button has just opened something in, until the
 * reader's next click: what they opened stays under the pointer.
 *
 * The browser also scrolls the box by itself when it lays it out again, and
 * that scroll event looks like the reader's. `movedByLayout` tells them apart.
 */
export function watchScrollBox(box: HTMLElement, onLayout: () => void): ScrollBoxWatch {
  let moved = { at: -Infinity, up: false }
  // From a finger's first move until it lets go, however long it rests.
  let held = false
  let waiting = false
  let still: ReturnType<typeof setTimeout> | undefined
  let pressed: { row: HTMLElement; height: number; opened?: boolean } | undefined
  // Where each finger that landed in the box last was, until it lifts.
  const fingers = new Map<number, number>()
  const outerSize = () => `${box.offsetWidth}x${box.offsetHeight}`
  let outer = outerSize()
  const scrolling = () => held || performance.now() - moved.at < READER_SCROLL_GAP_MS
  const scrollingUp = () => moved.up && scrolling()
  const move = (up: boolean) => {
    moved = { at: performance.now(), up }
    clearTimeout(still)
    still = setTimeout(stopped, READER_SCROLL_GAP_MS)
  }
  const stopped = () => {
    if (!waiting || held) return
    waiting = false
    if (!pressed?.opened) onLayout()
  }
  const startOver = () => {
    moved = { at: -Infinity, up: false }
    held = waiting = false
    fingers.clear()
    clearTimeout(still)
  }
  const wheel = (event: WheelEvent) => { if (event.deltaY) move(event.deltaY < 0) }
  const touched = (event: TouchEvent) => {
    if (event.touches.length < 2) {
      held = false
      fingers.clear()
    }
    for (const { identifier, clientY } of event.changedTouches) fingers.set(identifier, clientY)
    // On what is touched itself: redrawn meanwhile, it no longer passes them on.
    event.target?.addEventListener('touchmove', dragged, { passive: true })
    for (const type of ['touchend', 'touchcancel']) event.target?.addEventListener(type, lifted)
  }
  const dragged = (event: Event) => {
    for (const { identifier, clientY } of (event as TouchEvent).changedTouches) {
      const from = fingers.get(identifier)
      if (from === undefined || clientY === from) continue
      fingers.set(identifier, clientY)
      held = true
      move(clientY > from)
    }
  }
  const lifted = (event: Event) => {
    for (const { identifier } of (event as TouchEvent).changedTouches) fingers.delete(identifier)
    if (!held || fingers.size) return
    held = false
    move(moved.up)
  }
  // A row the box itself has just rewrapped tells nothing of what its button opened.
  const settle = (press: NonNullable<typeof pressed>) => {
    press.opened ??= press.row.offsetHeight !== press.height && outerSize() === outer
  }
  const clicked = (event: Event) => {
    const row = event.target instanceof Element && event.target.closest('button, summary')?.closest<HTMLElement>(ROW)
    pressed = undefined
    if (!row || !box.contains(row)) return
    const press = { row, height: row.offsetHeight }
    pressed = press
    // What a button opens is there by the next frame. What comes later came by itself.
    requestAnimationFrame(() => settle(press))
  }
  const scrolled = () => { if (scrolling()) move(moved.up) }
  const key = (event: KeyboardEvent) => {
    if (event.target !== document.body && !(event.target instanceof Node && box.contains(event.target))) return
    // A focused button takes only Space for itself.
    const typing = event.target instanceof Element && event.target.closest(
      `input, textarea, select, [contenteditable="true"]${event.key === ' ' ? ', button, summary' : ''}`)
    const up = UP_KEYS.has(event.key) || (event.key === ' ' && event.shiftKey)
    if ((up || DOWN_KEYS.has(event.key)) && !typing) move(up)
  }
  // Only the scrollbar lies past the client width: a press on a link or a tool isn't a scroll.
  const pointer = (event: PointerEvent) => {
    if (event.target === box && event.offsetX >= box.clientWidth) move(true)
  }
  box.addEventListener('wheel', wheel, { passive: true })
  box.addEventListener('touchstart', touched, { passive: true })
  box.addEventListener('pointerdown', pointer)
  window.addEventListener('click', clicked, true)
  box.addEventListener('scroll', scrolled, { passive: true })
  window.addEventListener('keydown', key, true)

  let sizes: ResizeObserver | undefined
  let children: MutationObserver | undefined
  let width = box.clientWidth
  // How far from the conversation's end each of its last rows began and ended, when the reader was last there.
  let tail: { row: Element; top: number; bottom: number }[] = []
  const place = (row: Element, end: number) => {
    const from = box.getBoundingClientRect().top + box.clientTop + end
    const { top, bottom } = row.getBoundingClientRect()
    return { top: from - top, bottom: from - bottom }
  }
  const endInView = () => {
    if (!sizes) return
    tail = [...box.querySelectorAll<HTMLElement>(ROW)].slice(-TAIL_ROWS)
      .filter((row) => row.offsetHeight && !row.matches('.message-stack'))
      .map((row) => ({ row, ...place(row, box.scrollHeight - box.scrollTop) }))
  }
  /**
   * Whether the view is where the browser moved it, to what was the end for a
   * moment: one of the last rows is as far from the view's end as it was from
   * the conversation's, or none is lower in the view, as what left above since
   * brought them all higher. A reader who goes up moves them lower.
   */
  const movedToAnEnd = () => {
    const now = new Map(tail.filter(({ row }) => box.contains(row)).map((was) => {
      const { top, bottom } = place(was.row, box.clientHeight)
      // A reply grows below where it began, and a fold shrinks above where it ended.
      return [was, [top - was.top, bottom - was.bottom]]
    }))
    // What left from under a row before the view moved brought it closer to the
    // end. What another took the place of left it where it was.
    let gone = 0
    return tail.length > 0 && (![...now.values()].some((higher) => Math.max(...higher) <= -1) ||
      tail.toReversed().some((was, index, rows) => {
        const edges = now.get(was)
        if (!edges) {
          gone += (rows[index + 1]?.bottom ?? was.bottom) - was.bottom
          return false
        }
        const higher = edges.flatMap((by) => [by, by + gone])
        // At the start, all of it may have fitted for that moment, with room to spare.
        return box.scrollTop <= 0 ? Math.max(...higher) > -0.5 : higher.some((by) => Math.abs(by) < 1.5)
      }))
  }
  if (typeof ResizeObserver === 'function') {
    sizes = new ResizeObserver(() => {
      const size = outerSize()
      if (pressed) settle(pressed)
      const height = pressed?.row.offsetHeight ?? 0
      const opening = pressed?.opened && size === outer && height !== pressed.height
      if (pressed) pressed.height = height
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
    readerScrolling: scrolling,
    readerScrollingUp: scrollingUp,
    waitsForReader() {
      if (!scrollingUp()) return false
      waiting = true
      return true
    },
    startOver,
    movedByLayout: (top) => Boolean(sizes) && !scrollingUp() && (
      box.clientWidth !== width ||
      (box.scrollTop > top && !(pressed?.opened && scrolling())) ||
      (box.scrollTop < top && movedToAnEnd())),
    endInView,
    holdsOpened: () => Boolean(pressed?.opened),
    stop() {
      startOver()
      sizes?.disconnect()
      children?.disconnect()
      box.removeEventListener('wheel', wheel)
      box.removeEventListener('touchstart', touched)
      box.removeEventListener('pointerdown', pointer)
      window.removeEventListener('click', clicked, true)
      box.removeEventListener('scroll', scrolled)
      window.removeEventListener('keydown', key, true)
    },
  }
}
