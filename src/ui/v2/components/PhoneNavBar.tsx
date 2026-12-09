import { List, Plus, Settings } from 'lucide-react'
import type { Ref } from 'react'
import { OracleButton, type OracleIndicator } from '../../../ManagerAssistant'
import { OracleIcon } from '../../../oracle-icon'

export const phoneSessionsId = 'v2-phone-sessions'

interface PhoneNavBarProps {
  oracle: OracleIndicator
  oracleOpen: boolean
  sessionsOpen: boolean
  sessionsButtonRef?: Ref<HTMLButtonElement>
  onOracle: (keyboard: boolean) => void
  onSessions: (keyboard: boolean) => void
  onSettings: (opener: HTMLButtonElement) => void
  onNewSession: () => void
}

export function PhoneNavBar({
  oracle, oracleOpen, sessionsOpen, sessionsButtonRef,
  onOracle, onSessions, onSettings, onNewSession,
}: PhoneNavBarProps) {
  return (
    <div className="v2-phone-nav">
      <nav aria-label="Phone navigation" className="v2-phone-nav__pill">
        {oracle.available ? (
          <OracleButton navigation className="v2-phone-nav__action" indicator={oracle} onToggle={(event) => onOracle(event.detail === 0)} open={oracleOpen} />
        ) : (
          <button aria-label="Oracle, unavailable" className="v2-phone-nav__action" disabled type="button">
            <OracleIcon aria-hidden="true" size={18} strokeWidth={1.8} />
            <span>Oracle</span>
          </button>
        )}
        <button
          aria-controls={phoneSessionsId}
          aria-current={!oracleOpen ? 'page' : undefined}
          aria-expanded={sessionsOpen}
          className="v2-phone-nav__action"
          onClick={(event) => onSessions(event.detail === 0)}
          ref={sessionsButtonRef}
          type="button"
        >
          <List aria-hidden="true" size={21} />
          <span>Sessions</span>
        </button>
        <button className="v2-phone-nav__action" onClick={(event) => onSettings(event.currentTarget)} type="button">
          <Settings aria-hidden="true" size={20} />
          <span>Settings</span>
        </button>
      </nav>
      <button aria-label="New session" className="v2-phone-nav__plus" onClick={onNewSession} type="button">
        <Plus aria-hidden="true" size={24} />
      </button>
    </div>
  )
}
