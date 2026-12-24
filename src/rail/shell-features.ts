import { Bell, CalendarClock, Monitor } from 'lucide-react'
import type { PreviewFeature } from '../../shared/feature-flags'
import type { ClientFeature } from '../features/registry'

/** The preview features offered as navigation entries, in their default order. */
export function shellFeatures(
  effective: Readonly<Record<PreviewFeature, boolean>>,
  unreadCount: number,
  onOpen: ((id: string) => void) | undefined,
): ClientFeature[] {
  return [
    ...(effective.hostMonitorView ? [{ id: 'host', label: 'Host monitor', icon: Monitor, railEntry: { order: 10 }, open: () => onOpen?.('host') }] : []),
    ...(effective.notificationPanel ? [{ id: 'notifications', label: 'Notifications', icon: Bell, railEntry: { order: 20, badge: unreadCount }, open: () => onOpen?.('notifications') }] : []),
    ...(effective.schedulerView ? [{ id: 'scheduler', label: 'Scheduler', icon: CalendarClock, railEntry: { order: 30 }, open: () => onOpen?.('scheduler') }] : []),
  ]
}
