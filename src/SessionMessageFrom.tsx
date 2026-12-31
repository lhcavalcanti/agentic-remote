import { useContext } from 'react'
import type { SessionReferenceTarget } from '../shared/session-references'
import { SessionReferencesContext } from './ui/v2/conversation-attachments'

/** Who wrote a prompt another session left: that session, opened from here while it is listed. */
export function SessionMessageFrom({ from }: { from: SessionReferenceTarget & { title: string } }) {
  const references = useContext(SessionReferencesContext)
  const session = references?.find(from)
  if (!session || !references) return <span className="message__from">From <bdi>{from.title}</bdi></span>
  return (
    <button className="message__from" onClick={() => references.open(session)}
      title={`Open ${session.title} on ${session.computerName}`} type="button">
      From <bdi>{session.title}</bdi>
    </button>
  )
}
