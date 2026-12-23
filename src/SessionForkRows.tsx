import { Fragment, isValidElement, type ReactNode } from 'react'
import type { ManagedSession } from '../shared/contracts'
import type { SessionForkRow } from './session-navigation-view'
import { sessionKey } from './session-presentation'
import './session-fork-rows.css'

function ForkGroup({ title, children }: { title: string; children: ReactNode }) {
  return <div aria-label={`Forks of ${title}`} className="session-fork-children" role="group">{children}</div>
}

export function SessionForkRows({ rows, renderRow, renderStartingForks }: {
  rows: readonly SessionForkRow[]
  renderRow: (session: ManagedSession) => ReactNode
  /** Forks of this session that are still starting, listed after its forks. */
  renderStartingForks?: (session: ManagedSession) => ReactNode[]
}) {
  return rows.map(({ session, children }) => {
    const starting = renderStartingForks?.(session) ?? []
    return (
      <Fragment key={sessionKey(session)}>
        {renderRow(session)}
        {children.length || starting.length ? (
          <ForkGroup title={session.title}>
            <SessionForkRows rows={children} renderRow={renderRow} renderStartingForks={renderStartingForks} />
            {/* The connector is the wrapper's, as a starting row marks its own edge with ::after. */}
            {starting.map((row, index) => (
              <div className="session-fork-starting" key={isValidElement(row) && row.key !== null ? row.key : index}>{row}</div>
            ))}
          </ForkGroup>
        ) : null}
      </Fragment>
    )
  })
}
