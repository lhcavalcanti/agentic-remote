import { useEffect } from 'react'
import { MessagesSquare } from 'lucide-react'
import type { ManagedSession } from '../../shared/contracts'
import { mentionName, mentionOptionId } from './session-mentions'
import type { SessionMentions } from './use-session-mentions'

export function SessionMentionMenu({ id, choices, active, choose, stateLabel }: Pick<
  SessionMentions, 'choices' | 'active' | 'choose'
> & { id: string; stateLabel: (session: ManagedSession) => string }) {
  const activeId = active && mentionOptionId(active)
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' })
  }, [activeId])
  return (
    <div
      aria-label="Sessions"
      className="command-menu"
      id={id}
      // The message box keeps focus, and a phone its keyboard.
      onMouseDown={(event) => event.preventDefault()}
      role="listbox"
    >
      {choices.map((session) => (
        <button
          aria-selected={session === active}
          className={`command-menu__item ${session === active ? 'command-menu__item--selected' : ''}`}
          id={mentionOptionId(session)}
          key={mentionOptionId(session)}
          onClick={() => choose(session)}
          role="option"
          tabIndex={-1}
          type="button"
        >
          <MessagesSquare aria-hidden="true" size={14} />
          <span>
            <strong>{mentionName(session.title)}</strong>
            <small>{session.computerName}</small>
          </span>
          <em>{stateLabel(session)}</em>
        </button>
      ))}
    </div>
  )
}
