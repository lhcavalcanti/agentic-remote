/**
 * The one rule for a pane whose height or content changes, as when a bottom
 * notice shortens it: a pane that was following its end, and only such a pane,
 * calls this to stay there, or as near as it goes while a control focused
 * within it stays in sight. A pane the reader scrolled up skips it and keeps
 * its reading position. Oracle's transcript, the conversation timeline and
 * the outer conversation all follow through it.
 */
export function pinEndKeepingFocus(scroller: HTMLElement) {
  const focused = document.activeElement
  if (focused && focused !== scroller && scroller.contains(focused)) {
    const box = focused.getBoundingClientRect()
    // Before layout, as in jsdom, nothing is in sight to keep.
    if (box.width || box.height) {
      const room = box.top - (scroller.getBoundingClientRect().top + scroller.clientTop)
      if (room < scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop) {
        if (room > 0) scroller.scrollTop += room
        return
      }
    }
  }
  scroller.scrollTop = scroller.scrollHeight
}
