import { BookOpen, Maximize2, Minimize2, PanelRightClose } from 'lucide-react'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { OracleIcon } from '../../../oracle-icon'

export type PanelTab = 'oracle' | 'knowledge'

export function DesktopPanel({
  enabled, active, oracleAvailable, oracleHost, expanded, onSelect, onHide, onExpand, children,
}: {
  enabled: boolean
  active?: PanelTab
  oracleAvailable: boolean
  oracleHost: (host: HTMLDivElement | null) => void
  expanded: boolean
  onSelect: (tab: PanelTab) => void
  onHide: () => void
  onExpand: () => void
  children: ReactNode
}) {
  const strip = useRef<HTMLDivElement>(null)
  const tabs: PanelTab[] = oracleAvailable ? ['oracle', 'knowledge'] : ['knowledge']
  function navigate(event: KeyboardEvent, index: number) {
    let next: number
    switch (event.key) {
      case 'Home': next = 0; break
      case 'End': next = tabs.length - 1; break
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break
      case 'ArrowRight': next = (index + 1) % tabs.length; break
      default: return
    }
    event.preventDefault()
    strip.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
    if (active !== tabs[next]) onSelect(tabs[next])
  }

  // Keep the reader at the same React position across breakpoint changes.
  // Outside desktop v2 the two wrappers contribute no layout or landmarks.
  const shell = enabled
    ? { className: 'side-panel', id: 'side-panel', role: 'complementary', 'aria-label': 'Side panel', hidden: !active }
    : { style: { display: 'contents' } }
  const reader = enabled
    ? { id: 'pane-knowledge', role: 'tabpanel', 'aria-labelledby': 'tab-knowledge', hidden: active !== 'knowledge' }
    : { style: { display: 'contents' } }
  return (
    <div {...shell}>
      {enabled && <div className="side-panel__header">
        <div role="tablist" aria-label="Side panel" ref={strip}>
          {tabs.map((tab, index) => (
            <button
              key={tab}
              id={`tab-${tab}`}
              aria-controls={`pane-${tab}`}
              aria-selected={active === tab}
              tabIndex={active === tab ? 0 : -1}
              role="tab"
              type="button"
              onClick={() => { if (active !== tab) onSelect(tab) }}
              onKeyDown={(event) => navigate(event, index)}
            >
              {tab === 'oracle' ? <OracleIcon aria-hidden="true" size={16} /> : <BookOpen aria-hidden="true" size={16} />}
              {tab === 'oracle' ? 'Oracle' : 'Knowledge'}
            </button>
          ))}
        </div>
        {active === 'knowledge' ? (
          <button type="button" className="icon-button" onClick={onExpand} aria-pressed={expanded}
            aria-label={expanded ? 'Minimize knowledge panel' : 'Expand knowledge panel'}>
            {expanded ? <Minimize2 aria-hidden="true" size={16} /> : <Maximize2 aria-hidden="true" size={16} />}
          </button>
        ) : null}
        <button type="button" className="icon-button" aria-label="Hide side panel" title="Hide side panel" onClick={onHide}>
          <PanelRightClose aria-hidden="true" size={18} />
        </button>
      </div>}
      {enabled && oracleAvailable ? (
        <div id="pane-oracle" role="tabpanel" aria-labelledby="tab-oracle" hidden={active !== 'oracle'} ref={oracleHost} />
      ) : null}
      <div {...reader}>{children}</div>
    </div>
  )
}
