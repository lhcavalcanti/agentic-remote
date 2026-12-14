import { useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, ReactNode } from 'react'
import { PauseFollowingContext, RevealSentMessageContext, sentMessageLength } from './sent-message'

/**
 * The text of a message the user sent. A long one starts collapsed behind
 * Show all; marked with its length, it is collapsed by the stylesheet only
 * where it passes the device's limit. The whole text always stays in the page
 * for copying and screen readers.
 */
export function SentMessageContent({
  content,
  className,
  children,
  compact = false,
}: {
  content: string
  className: string
  children: ReactNode
  compact?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const pauseFollowing = useContext(PauseFollowingContext)
  const id = useId()
  const contentRef = useRef<HTMLDivElement>(null)
  const collapsedByReader = useRef(false)
  const focusedControl = useRef<HTMLElement | null>(null)
  const reveal = useCallback(() => {
    if (expanded) return
    pauseFollowing()
    setExpanded(true)
  }, [expanded, pauseFollowing])

  useLayoutEffect(() => {
    if (expanded && focusedControl.current) {
      focusedControl.current.scrollIntoView?.({ block: 'nearest' })
      focusedControl.current = null
    }
    if (expanded || !collapsedByReader.current) return
    collapsedByReader.current = false
    // Collapsing pulls everything below it up, which can leave the message
    // above the view; bring it back to where the reader is.
    contentRef.current?.closest('.message')?.scrollIntoView?.({ block: 'nearest' })
  }, [expanded])

  function revealFocusedControl({ target, currentTarget }: FocusEvent<HTMLDivElement>) {
    if (!(target instanceof HTMLElement) || expanded || currentTarget.scrollHeight <= currentTarget.clientHeight) return
    const fade = parseFloat(getComputedStyle(currentTarget).lineHeight) || 0
    if (target.getBoundingClientRect().bottom <= currentTarget.getBoundingClientRect().bottom - fade) return
    focusedControl.current = target
    reveal()
  }

  const length = sentMessageLength(content)
  if (length === 'short') return <div className={className}>{children}</div>
  return (
    <>
      <div
        className={`${className} message__content--${length}${expanded ? '' : ' message__content--collapsed'}`}
        id={id}
        onFocus={compact ? revealFocusedControl : undefined}
        ref={contentRef}
      >
        {compact ? <RevealSentMessageContext.Provider value={reveal}>{children}</RevealSentMessageContext.Provider> : children}
      </div>
      <button
        aria-controls={id}
        aria-expanded={expanded}
        className={`message__expand message__expand--${length}`}
        onClick={() => {
          if (expanded) collapsedByReader.current = true
          else pauseFollowing()
          setExpanded(!expanded)
        }}
        type="button"
      >
        {expanded ? 'Show less' : compact ? 'Read more' : 'Show all'}
      </button>
    </>
  )
}
