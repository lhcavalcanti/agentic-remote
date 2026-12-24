import { useContext, type ReactNode } from 'react'
import { BookOpen, History, List, MonitorCog } from 'lucide-react'
import { normalizeRailOrder, type RailEntryId } from '../../../../shared/rail-order'
import { OracleButton, type OracleIndicator } from '../../../ManagerAssistant'
import { usePreviewFeatures } from '../../../preview-features'
import { ShellEntryButton, ShellNavigation } from '../../../rail/ShellNavigation'
import { shellFeatures } from '../../../rail/shell-features'
import { SettingsPageNavigationContext } from '../../../settings/settings-page-navigation'

interface DesktopRailProps {
  brandIcon: string
  knowledgeOpen: boolean
  oracle: OracleIndicator
  oracleOpen: boolean
  /** The saved rail order; unset is the default order. */
  order?: readonly string[]
  unreadCount: number
  onSessions: () => void
  onKnowledge: () => void
  onRecentlyClosed: () => void
  onManageComputers: (opener: HTMLButtonElement) => void
  onOracle: () => void
  onNewSession: () => void
  onSettings: (opener: HTMLButtonElement) => void
  onOpen: (id: string) => void
}

export function DesktopRail({
  brandIcon, knowledgeOpen, oracle, oracleOpen, order, unreadCount,
  onSessions, onKnowledge, onRecentlyClosed, onManageComputers, onOracle, onNewSession, onSettings, onOpen,
}: DesktopRailProps) {
  const settingsOpen = useContext(SettingsPageNavigationContext)
  const { effective } = usePreviewFeatures()
  const features = new Map(shellFeatures(effective, unreadCount, onOpen).map((feature) => [feature.id, feature]))
  const entry = (id: RailEntryId): ReactNode => {
    switch (id) {
      case 'sessions':
        return <button aria-current={!settingsOpen ? 'page' : undefined} aria-label="Sessions" className="shell-rail__entry" key={id} onClick={onSessions} title="Sessions" type="button">
          <List aria-hidden="true" size={20} />
        </button>
      case 'oracle':
        return <OracleButton compact navigation indicator={oracle} key={id} onToggle={onOracle} open={oracleOpen} />
      case 'knowledge':
        return <button aria-label="Knowledge" aria-pressed={knowledgeOpen} className="shell-rail__entry" key={id} onClick={onKnowledge} title="Knowledge" type="button">
          <BookOpen aria-hidden="true" size={20} />
        </button>
      case 'recentlyClosed':
        return <button aria-label="Recently closed" className="shell-rail__entry" key={id} onClick={onRecentlyClosed} title="Recently closed" type="button">
          <History aria-hidden="true" size={20} />
        </button>
      default: {
        const feature = features.get(id)
        return feature ? <ShellEntryButton feature={feature} key={id} /> : null
      }
    }
  }
  return (
    <ShellNavigation
      layout="v2-desktop"
      onNewSession={onNewSession}
      onOpen={onOpen}
      onOracle={onOracle}
      onSettings={onSettings}
      desktopFooter={(
        <button aria-label="Manage computers" className="shell-rail__entry" onClick={(event) => onManageComputers(event.currentTarget)} title="Manage computers" type="button">
          <MonitorCog aria-hidden="true" size={20} />
        </button>
      )}
      primary={(
        <div className="v2-rail__primary">
          <img alt="" className="v2-rail__mark" height={30} src={brandIcon} width={30} />
          {normalizeRailOrder(order).map(entry)}
        </div>
      )}
      unreadCount={unreadCount}
    />
  )
}
