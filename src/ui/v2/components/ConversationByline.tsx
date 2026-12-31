import { SquareTerminal } from 'lucide-react'
import type { AgentProvider, MessageRole } from '../../../../shared/contracts'
import type { SessionReferenceTarget } from '../../../../shared/session-references'
import { SessionMessageFrom } from '../../../SessionMessageFrom'
import { Avatar } from './Avatar'

export function ConversationByline({ role, provider, from }: {
  role: MessageRole
  /** The session that left a user's prompt, when the user didn't write it. */
  from?: SessionReferenceTarget & { title: string }
  provider?: AgentProvider
}) {
  if (role === 'user') return <span className="conversation-byline conversation-byline--user">
    {from ? <SessionMessageFrom from={from} /> : 'You'}
  </span>
  return (
    <span className="conversation-byline">
      {role === 'assistant' ? <Avatar variant="session" size={20} decorative />
        : <span className="conversation-byline__mark"><SquareTerminal aria-hidden="true" size={12} /></span>}
      <span>{role === 'notice' ? 'Command' : provider === 'claude' ? 'Claude' : 'Copilot'}</span>
    </span>
  )
}

export function ConversationResponding() {
  return <span className="conversation-responding"><span aria-hidden="true">···</span>Responding</span>
}
