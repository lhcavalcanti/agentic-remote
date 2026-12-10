import type { ActivityStatus } from '../../../../shared/contracts'
import { activityStatusLabel } from '../../../activity-presentation'

export function ConversationActivityStatus({ status, failed = 0 }: { status: ActivityStatus; failed?: number }) {
  if (!failed && status === 'completed') return null
  const label = failed > 0 ? `${failed} failed` : activityStatusLabel(status)
  return <span className="conversation-status" data-status={failed > 0 ? 'failed' : status}>{label}</span>
}
