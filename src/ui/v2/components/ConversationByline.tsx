import { Bot, SquareTerminal, UserRound } from 'lucide-react'
import type { AgentProvider, MessageRole } from '../../../../shared/contracts'
import { providerName } from '../../../session-presentation'

export function ConversationByline({ role, provider, streaming }: {
  role: MessageRole
  provider?: AgentProvider
  streaming?: boolean
}) {
  const Icon = role === 'user' ? UserRound : role === 'notice' ? SquareTerminal : Bot
  return (
    <span className="conversation-byline">
      <span className="conversation-byline__mark"><Icon aria-hidden="true" size={12} /></span>
      <span>{role === 'user' ? 'You' : role === 'notice' ? 'Command' : providerName(provider)}</span>
      {role === 'assistant' && streaming ? (
        <span className="conversation-status">Responding</span>
      ) : null}
    </span>
  )
}
