import { Bell, BookOpen, CalendarClock, ChevronDown, ChevronUp, History, List, Monitor, type LucideIcon } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { PreviewFeature } from '../../shared/feature-flags'
import { moveRailEntry, normalizeRailOrder, withUnknownRailEntries, type RailEntryId } from '../../shared/rail-order'
import { OracleIcon } from '../oracle-icon'
import { usePreviewFeatures } from '../preview-features'
import { SettingScope } from './controls'

const railEntries: Record<RailEntryId, { name: string; icon: LucideIcon | typeof OracleIcon; preview?: PreviewFeature }> = {
  sessions: { name: 'Sessions', icon: List },
  oracle: { name: 'Oracle', icon: OracleIcon },
  knowledge: { name: 'Knowledge', icon: BookOpen },
  recentlyClosed: { name: 'Recently closed', icon: History },
  host: { name: 'Host monitor', icon: Monitor, preview: 'hostMonitorView' },
  notifications: { name: 'Notifications', icon: Bell, preview: 'notificationPanel' },
  scheduler: { name: 'Scheduler', icon: CalendarClock, preview: 'schedulerView' },
}

export interface RailOrderSettingProps {
  /** The saved order; unset is the default order. */
  value: readonly string[] | undefined
  /** Receives the new order, with any entries only a newer release knows kept in place. */
  onChange: (order: string[]) => void
  onReset: () => void
  /** Whether the hub has confirmed Oracle is off; unknown while it loads. */
  oracleOff?: boolean
}

/** The order of the desktop rail's entries, which the hub keeps for every browser. */
export function RailOrderSetting({ value, onChange, onReset, oracleOff = false }: RailOrderSettingProps) {
  const id = useId()
  const { effective } = usePreviewFeatures()
  const order = normalizeRailOrder(value)
  const [announcement, setAnnouncement] = useState('')
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const pendingFocus = useRef<{ entry: RailEntryId; step: -1 | 1 } | undefined>(undefined)
  const key = order.join(' ')

  // A moved entry's button is re-placed in the list, so focus is put back on it.
  // At either end it stays focusable (aria-disabled), so a quick repeat press
  // does nothing instead of landing on the other move and undoing this one.
  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    pendingFocus.current = undefined
    buttons.current.get(`${pending.entry}:${pending.step}`)?.focus()
  }, [key])

  const move = (entry: RailEntryId, step: -1 | 1) => {
    const next = moveRailEntry(order, entry, step)
    if (next.join(' ') === key) return
    pendingFocus.current = { entry, step }
    onChange(withUnknownRailEntries(value, next))
    setAnnouncement(`${railEntries[entry].name} moved to position ${next.indexOf(entry) + 1} of ${next.length}.`)
  }

  return (
    <section className="app-settings-section rail-order">
      <div className="app-settings-section__title">
        <h4 id={`${id}-heading`}>Rail order</h4>
        <SettingScope synced />
      </div>
      <p className="dialog-message">
        The order of the entries at the top of the rail; change it with Move up and Move down. Manage computers and App
        settings stay at the bottom.
      </p>
      {/* Safari leaves a list without markers out of the accessibility tree's lists unless the role is explicit. */}
      <ol aria-labelledby={`${id}-heading`} className="rail-order__list" role="list">
        {order.map((entry, index) => {
          const { name, icon: Icon, preview } = railEntries[entry]
          const off = entry === 'oracle' ? oracleOff : preview !== undefined && !effective[preview]
          return (
            <li className={`rail-order__entry${off ? ' rail-order__entry--off' : ''}`} key={entry}>
              <Icon aria-hidden="true" size={18} />
              <span className="rail-order__name">{off ? `${name} (off)` : name}</span>
              {([-1, 1] as const).map((step) => (
                <button
                  aria-disabled={(step < 0 ? index === 0 : index === order.length - 1) || undefined}
                  aria-label={`Move ${name} ${step < 0 ? 'up' : 'down'}`}
                  className="icon-button rail-order__move"
                  key={step}
                  onClick={() => move(entry, step)}
                  ref={(element) => {
                    if (element) buttons.current.set(`${entry}:${step}`, element)
                    else buttons.current.delete(`${entry}:${step}`)
                  }}
                  title={step < 0 ? 'Move up' : 'Move down'}
                  type="button"
                >
                  {step < 0 ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
                </button>
              ))}
            </li>
          )
        })}
      </ol>
      <div className="rail-order__actions">
        <button
          className="secondary-button"
          onClick={() => {
            onReset()
            setAnnouncement('Rail order reset to default.')
          }}
          type="button"
        >
          Reset to default
        </button>
      </div>
      <p aria-live="polite" className="visually-hidden" role="status">{announcement}</p>
    </section>
  )
}
