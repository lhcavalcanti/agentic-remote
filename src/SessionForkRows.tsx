import { Fragment, type ReactNode } from 'react'
import type { ManagedSession } from '../shared/contracts'
import type { SessionForkRow } from './session-navigation-view'
import { sessionKey } from './session-presentation'
import './session-fork-rows.css'

function ForkGroup({ title, children }: { title: string; children: ReactNode }) {
  return <div aria-label={`Forks of ${title}`} className="session-fork-children" role="group">{children}</div>
}

export function SessionForkRows({ rows, renderRow }: {
  rows: readonly SessionForkRow[]
  renderRow: (session: ManagedSession) => ReactNode
}) {
  return rows.map(({ session, children }) => (
    <Fragment key={sessionKey(session)}>
      {renderRow(session)}
      {children.length ? (
        <ForkGroup title={session.title}><SessionForkRows rows={children} renderRow={renderRow} /></ForkGroup>
      ) : null}
    </Fragment>
  ))
}
