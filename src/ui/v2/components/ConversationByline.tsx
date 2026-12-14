import { SquareTerminal } from 'lucide-react'
import type { AgentProvider, MessageRole } from '../../../../shared/contracts'
import { Avatar } from './Avatar'

export function ConversationByline({ role, provider }: {
  role: MessageRole
  provider?: AgentProvider
}) {
  if (role === 'user') return <span className="conversation-byline conversation-byline--user">You</span>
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
