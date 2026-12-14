import { useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, ReactNode } from 'react'

export function PhoneStatusline({ children }: { children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<'none' | 'start' | 'end' | 'both'>('none')

  function updateEdges() {
    const element = scroller.current
    if (!element) return
    const offset = Math.abs(element.scrollLeft)
    const start = offset > 1
    const end = element.scrollWidth - element.clientWidth - offset > 1
    setEdges(start ? end ? 'both' : 'start' : end ? 'end' : 'none')
  }

  useLayoutEffect(() => {
    updateEdges()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateEdges)
    if (scroller.current) observer.observe(scroller.current)
    if (row.current) observer.observe(row.current)
    return () => observer.disconnect()
  }, [])

  function revealFocusedPill({ currentTarget, target }: FocusEvent<HTMLDivElement>) {
    if (target === currentTarget) return
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return
      const viewport = currentTarget.getBoundingClientRect()
      const pill = target.getBoundingClientRect()
      const inset = parseFloat(getComputedStyle(currentTarget).scrollPaddingInlineStart) || 0
      const start = viewport.left + inset
      const end = viewport.right - inset
      const offset = pill.left < start ? pill.left - start : pill.right > end ? pill.right - end : 0
      if (offset) currentTarget.scrollBy({ left: offset, behavior: 'instant' })
    })
  }

  function scrollFromKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    // Native arrow scrolling could carry a focused pill out of view.
    if (event.target !== event.currentTarget) return
    event.currentTarget.scrollBy({ left: event.key === 'ArrowRight' ? 48 : -48, behavior: 'instant' })
  }

  return (
    <div className="phone-statusline" data-overflow={edges}>
      <div aria-label="Session status" className="web-statusline web-statusline--phone"
        data-testid="web-statusline" onFocus={revealFocusedPill} onKeyDown={scrollFromKeyboard}
        onScroll={updateEdges} ref={scroller} role="region"
        tabIndex={edges === 'none' ? undefined : 0}>
        <div className="web-statusline__row" ref={row}>{children}</div>
      </div>
    </div>
  )
}
