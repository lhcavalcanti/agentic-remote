import { Bell, CalendarClock, Monitor, Plus, Settings, SlidersVertical } from 'lucide-react'
import { useContext } from 'react'
import type { ReactNode } from 'react'
import { OracleIcon } from '../oracle-icon'
import { railEntries, type ClientFeature } from '../features/registry'
import { usePreviewFeatures } from '../preview-features'
import { initials, useDisplayName } from './display-name'
import { SettingsPageNavigationContext } from '../settings/settings-page-navigation'
import './rail.css'

export function ShellNavigation({ layout = 'legacy', primary, desktopFooter, displayName, onNewSession, onSettings, onOracle, onOpen, unreadCount = 0, offscreen = false, oracleAvailable = false }: {
  layout?: 'legacy' | 'v2-desktop' | 'v2-inline'
  primary?: ReactNode
  desktopFooter?: ReactNode
  displayName?: string
  onNewSession(): void
  onSettings(opener: HTMLButtonElement): void
  onOracle(): void
  onOpen?(id: string): void
  unreadCount?: number
  offscreen?: boolean
  oracleAvailable?: boolean
}) {
  const { effective } = usePreviewFeatures()
  const settingsCurrent = useContext(SettingsPageNavigationContext)
  const legacyRail = layout === 'legacy' && effective.desktopRail
  const rail = legacyRail || layout === 'v2-desktop'
  const name = useDisplayName(displayName, legacyRail) || 'User'
  const features: ClientFeature[] = [
    ...(effective.hostMonitorView ? [{ id: 'host', label: 'Host monitor', icon: Monitor, railEntry: { order: 10 }, open: () => onOpen?.('host') }] : []),
    ...(effective.notificationPanel ? [{ id: 'notifications', label: 'Notifications', icon: Bell, railEntry: { order: 20, badge: unreadCount }, open: () => onOpen?.('notifications') }] : []),
    ...(effective.schedulerView ? [{ id: 'scheduler', label: 'Scheduler', icon: CalendarClock, railEntry: { order: 30 }, open: () => onOpen?.('scheduler') }] : []),
    ...(rail ? [{ id: 'settings', label: 'App settings', icon: layout === 'v2-desktop' ? SlidersVertical : Settings, railEntry: { order: 100 }, open: onSettings }] : []),
  ]
  const entries = railEntries(features)
  if (!entries.length) return null
  // Without the rail, the entries sit as icons beside App settings in the
  // sidebar's settings row rather than in a footer of their own.
  return <nav className={`shell-rail${rail ? '' : ' shell-rail--inline'}`} aria-label="App navigation"
    inert={offscreen} aria-hidden={offscreen || undefined}>
    {layout === 'v2-desktop' ? primary : null}
    {legacyRail && <div className="shell-rail__top">
      {oracleAvailable && <button type="button" aria-label="Open Oracle" title="Open Oracle" className="icon-button" onClick={onOracle}><OracleIcon aria-hidden="true" size={24} strokeWidth={1.8} /></button>}
      <button aria-label="New session" title="New session" onClick={onNewSession} className="icon-button"><Plus size={22} /></button>
    </div>}
    <div className="shell-rail__footer">
      {legacyRail && <div className="shell-rail__identity" title={name}>
        <span className="shell-avatar" aria-hidden="true">{initials(name)}</span><span>{name}</span>
      </div>}
      {/* Icons only, named on hover and to assistive technology. */}
      <div className="shell-rail__entries">
        {layout === 'v2-desktop' ? desktopFooter : null}
        {entries.map(({ id, label, icon: Icon, railEntry, open }) =>
          <button key={id} type="button" className="shell-rail__entry" aria-label={railEntry?.badge ? `${label}, ${railEntry.badge} unread` : label}
            aria-current={settingsCurrent && id === 'settings' ? 'page' : undefined} title={label} onClick={(event) => open(event.currentTarget)}>
            <Icon aria-hidden="true" size={20} />
            {!!railEntry?.badge && <span className="shell-badge" aria-hidden="true">{railEntry.badge > 99 ? '99+' : railEntry.badge}</span>}
          </button>)}
      </div>
    </div>
  </nav>
}
