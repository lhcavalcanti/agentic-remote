import { Fragment, type ReactNode } from 'react'
import type { ManagedSession } from '../shared/contracts'
import { placeStartingForks, type SessionForkRow } from './session-navigation-view'
import { sessionKey } from './session-presentation'
import './session-fork-rows.css'

function ForkGroup({ title, children }: { title: string; children: ReactNode }) {
  return <div aria-label={`Forks of ${title}`} className="session-fork-children" role="group">{children}</div>
}

type StartingFork = { id: string; forksBefore?: readonly string[] }

export function SessionForkRows<T extends StartingFork>({ rows, renderRow, startingForks, renderStartingFork }: {
  rows: readonly SessionForkRow[]
  renderRow: (session: ManagedSession) => ReactNode
  /** Forks of this session that are still starting, placed among its forks. */
  startingForks?: (session: ManagedSession) => readonly T[]
  renderStartingFork?: (creation: T) => ReactNode
}) {
  return rows.map(({ session, children }) => {
    const placed = placeStartingForks(children, startingForks?.(session) ?? [])
    return (
      <Fragment key={sessionKey(session)}>
        {renderRow(session)}
        {placed.length ? (
          <ForkGroup title={session.title}>
            {placed.map((entry) => 'row' in entry ? (
              <SessionForkRows key={sessionKey(entry.row.session)} renderRow={renderRow}
                renderStartingFork={renderStartingFork} rows={[entry.row]} startingForks={startingForks} />
            ) : (
              // The connector is the wrapper's, as a starting row marks its own edge with ::after.
              <div className="session-fork-starting" key={entry.starting.id}>{renderStartingFork?.(entry.starting)}</div>
            ))}
          </ForkGroup>
        ) : null}
      </Fragment>
    )
  })
}
