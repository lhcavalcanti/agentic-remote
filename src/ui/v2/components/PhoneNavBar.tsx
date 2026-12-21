import { useContext, useId } from 'react'
import type { Ref } from 'react'
import { List, Plus, SlidersVertical } from 'lucide-react'
import { OracleButton, type OracleIndicator } from '../../../ManagerAssistant'
import { OracleIcon } from '../../../oracle-icon'
import { SettingsPageNavigationContext } from '../../../settings/settings-page-navigation'

export const phoneSessionsId = 'v2-phone-sessions'

interface PhoneNavBarProps {
  oracle: OracleIndicator
  oracleOpen: boolean
  sessionsOpen: boolean
  needsCount: number
  sessionsButtonRef?: Ref<HTMLButtonElement>
  onOracle: (keyboard: boolean) => void
  onSessions: (keyboard: boolean) => void
  onSettings: (opener: HTMLButtonElement) => void
  onNewSession: () => void
}

export function PhoneNavBar({
  oracle, oracleOpen, sessionsOpen, needsCount, sessionsButtonRef,
  onOracle, onSessions, onSettings, onNewSession,
}: PhoneNavBarProps) {
  const needsDescription = useId()
  const settingsOpen = useContext(SettingsPageNavigationContext)
  return (
    <div className="v2-phone-nav" data-settings-active={settingsOpen ? '' : undefined}>
      <nav aria-label="Phone navigation" className="v2-phone-nav__pill">
        <button aria-current={settingsOpen ? 'page' : undefined} className="v2-phone-nav__action" onClick={(event) => onSettings(event.currentTarget)} type="button">
          <SlidersVertical aria-hidden="true" size={22} />
          <span>Settings</span>
        </button>
        <button
          aria-controls={phoneSessionsId}
          aria-current={!oracleOpen && !settingsOpen ? 'page' : undefined}
          aria-describedby={needsCount > 0 ? needsDescription : undefined}
          aria-expanded={sessionsOpen && !settingsOpen}
          className="v2-phone-nav__action"
          onClick={(event) => onSessions(event.detail === 0)}
          ref={sessionsButtonRef}
          type="button"
        >
          <span className="v2-phone-nav__icon" aria-hidden="true">
            <List size={22} />
            {needsCount > 0 ? <span aria-hidden="true" className="v2-phone-nav__count">{needsCount > 99 ? '99+' : needsCount}</span> : null}
          </span>
          <span>Sessions</span>
        </button>
        {oracle.available ? (
          <OracleButton navigation className="v2-phone-nav__action" indicator={oracle} onToggle={(event) => onOracle(event.detail === 0)} open={oracleOpen && !settingsOpen} />
        ) : (
          <button
            aria-description={oracle.unavailableReason}
            aria-label="Oracle, unavailable"
            className="v2-phone-nav__action"
            disabled
            type="button"
          >
            <OracleIcon aria-hidden="true" size={22} strokeWidth={2} />
            <span>Oracle</span>
          </button>
        )}
      </nav>
      <button aria-label="New session" className="v2-phone-nav__plus" onClick={onNewSession} type="button">
        <Plus aria-hidden="true" size={26} />
      </button>
      {needsCount > 0 ? <span hidden id={needsDescription}>
        {needsCount === 1 ? '1 session needs you' : `${needsCount} sessions need you`}
      </span> : null}
    </div>
  )
}
