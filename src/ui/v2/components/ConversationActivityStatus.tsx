import type { ActivityStatus } from '../../../../shared/contracts'
import { activityStatusLabel } from '../../../activity-presentation'

export function ConversationActivityStatus({ status }: { status: ActivityStatus }) {
  return <span className="conversation-status">{activityStatusLabel(status)}</span>
}
