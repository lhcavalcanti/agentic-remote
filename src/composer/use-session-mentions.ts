import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { ManagedSession } from '../../shared/contracts'
import { sessionKey } from '../session-presentation'
import { matchingSessions, mentionAt, type SessionMention } from './session-mentions'

export interface SessionMentions {
  /** The sessions on offer, or none while there is no menu. */
  choices: ManagedSession[]
  active?: ManagedSession
  /** The message box's text changed under the reader's hands. */
  typed: (box: HTMLTextAreaElement, inputType?: string) => void
  /** The caret moved, which closes the menu but never opens it. */
  moved: (box: HTMLTextAreaElement) => void
  /** Whether the key was the menu's. */
  keyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => boolean
  choose: (session: ManagedSession) => void
}

/** The menu of sessions to refer to, which follows an `@` typed in the message box. */
export function useSessionMentions({ sessions, ownerKey, text, available, announce, onChoose }: {
  sessions: readonly ManagedSession[]
  /** The session being written to. */
  ownerKey: string | undefined
  text: string
  available: boolean
  announce: (message: string) => void
  onChoose: (session: ManagedSession, start: number, end: number) => void
}): SessionMentions {
  // The choices keep their places while the menu is open, so activity
  // elsewhere cannot move one from under a finger or the arrow keys.
  const [open, setOpen] = useState<SessionMention & { owner: string; keys: string[]; active: string }>()
  // The `@` last typed at: whether its menu was put away, or announced.
  const latest = useRef<{ owner: string; start: number; done?: boolean; said?: boolean } | undefined>(undefined)
  // Once its message is sent, or another draft is open, that `@` is gone.
  useEffect(() => {
    if (!text || latest.current?.owner !== ownerKey) latest.current = undefined
  }, [ownerKey, text])

  const shown = available && open && open.owner === ownerKey && text.startsWith(`@${open.query}`, open.start) ? open : undefined
  // One that was renamed or closed since is no choice any more.
  const choices = shown ? matchingSessions(sessions, shown.query, shown.owner, shown.keys)
    .filter((session) => shown.keys.includes(sessionKey(session))) : []
  const active = choices.find((session) => sessionKey(session) === shown?.active) ?? choices[0]
  // A choice that went stays away until something is typed, and so does a menu
  // without any, or without its place, as when another session is opened.
  // Neither may be there again and take Enter without the reader's doing.
  if (open && choices.length !== open.keys.length) {
    setOpen(active && { ...open, keys: choices.map(sessionKey), active: sessionKey(active) })
  }

  const mentionIn = (box: HTMLTextAreaElement) => available && box.selectionStart === box.selectionEnd
    ? mentionAt(box.value, box.selectionStart)
    : undefined

  function typed(box: HTMLTextAreaElement, inputType = '') {
    const mention = mentionIn(box)
    // Typed text ends at the caret, so an `@` right before it is a new one, also in the old one's place.
    if (mention?.query === '' && inputType.startsWith('insert')) latest.current = undefined
    if (latest.current && box.value[latest.current.start] !== '@') latest.current = undefined
    const before = shown && shown.start === mention?.start ? shown.keys : []
    const keys = mention && ownerKey ? matchingSessions(sessions, mention.query, ownerKey, before).map(sessionKey) : []
    if (!mention || !ownerKey || !keys.length) return setOpen(undefined)
    if (latest.current?.start !== mention.start) latest.current = { owner: ownerKey, start: mention.start }
    if (latest.current.done) return setOpen(undefined)
    if (!latest.current.said) {
      latest.current.said = true
      announce(`${keys.length === 1 ? '1 session' : `${keys.length} sessions`} to refer to. Up and Down move, Enter chooses, Escape closes.`)
    }
    setOpen({ ...mention, owner: ownerKey, keys, active: keys[0]! })
  }

  function moved(box: HTMLTextAreaElement) {
    if (!open) return
    const mention = mentionIn(box)
    if (mention?.start !== open.start || mention.query !== open.query) setOpen(undefined)
  }

  function putAway() {
    if (latest.current) latest.current.done = true
    setOpen(undefined)
  }

  function choose(session: ManagedSession) {
    if (!shown) return
    putAway()
    onChoose(session, shown.start, shown.start + 1 + shown.query.length)
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
    if (!shown || !active || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = choices[(choices.indexOf(active) + step + choices.length) % choices.length]!
      setOpen({ ...shown, active: sessionKey(next) })
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      choose(active)
    } else if (event.key === 'Escape') {
      putAway()
    } else {
      return false
    }
    event.preventDefault()
    return true
  }

  return { choices, active, typed, moved, keyDown, choose }
}
