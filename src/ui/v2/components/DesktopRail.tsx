import { useContext } from 'react'
import { BookOpen, History, List, MonitorCog } from 'lucide-react'
import { OracleButton, type OracleIndicator } from '../../../ManagerAssistant'
import { ShellNavigation } from '../../../rail/ShellNavigation'
import { SettingsPageNavigationContext } from '../../../settings/settings-page-navigation'

interface DesktopRailProps {
  brandIcon: string
  knowledgeOpen: boolean
  oracle: OracleIndicator
  oracleOpen: boolean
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
  brandIcon, knowledgeOpen, oracle, oracleOpen, unreadCount,
  onSessions, onKnowledge, onRecentlyClosed, onManageComputers, onOracle, onNewSession, onSettings, onOpen,
}: DesktopRailProps) {
  const settingsOpen = useContext(SettingsPageNavigationContext)
  return (
    <ShellNavigation
      layout="v2-desktop"
      onNewSession={onNewSession}
      onOpen={onOpen}
      onOracle={onOracle}
      onSettings={onSettings}
      desktopFooter={(
        <>
          <button aria-label="Manage computers" className="shell-rail__entry" onClick={(event) => onManageComputers(event.currentTarget)} title="Manage computers" type="button">
            <MonitorCog aria-hidden="true" size={20} />
          </button>
          <OracleButton compact navigation indicator={oracle} onToggle={onOracle} open={oracleOpen} />
        </>
      )}
      primary={(
        <div className="v2-rail__primary">
          <img alt="" className="v2-rail__mark" height={30} src={brandIcon} width={30} />
          <button aria-current={!settingsOpen ? 'page' : undefined} aria-label="Sessions" className="shell-rail__entry" onClick={onSessions} title="Sessions" type="button">
            <List aria-hidden="true" size={20} />
          </button>
          <button aria-label="Knowledge" aria-pressed={knowledgeOpen} className="shell-rail__entry" onClick={onKnowledge} title="Knowledge" type="button">
            <BookOpen aria-hidden="true" size={20} />
          </button>
          <button aria-label="Recently closed" className="shell-rail__entry" onClick={onRecentlyClosed} title="Recently closed" type="button">
            <History aria-hidden="true" size={20} />
          </button>
        </div>
      )}
      unreadCount={unreadCount}
    />
  )
}
