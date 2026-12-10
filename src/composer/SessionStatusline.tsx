import type { BackgroundTaskSnapshot, ManagedSession } from '../../shared/contracts'
import { BackgroundTasksStatus } from '../features/background-tasks/BackgroundTasksStatus'
import { computerTone, executionModeName, providerName, sessionKey, shortPath } from '../session-presentation'
import type { StatuslineSettings } from '../settings/types'
import { PhoneStatusline } from '../ui/v2/components/PhoneStatusline'

export function SessionStatusline({ session, settings, phone, tasks, onOpenTasks }: {
  session: ManagedSession
  settings: StatuslineSettings
  phone: boolean
  tasks?: { snapshot?: BackgroundTaskSnapshot }
  onOpenTasks: () => void
}) {
  const status = settings.status ? (
    <span className={`web-statusline__status web-statusline__status--${session.status}`}>{session.status}</span>
  ) : null
  const queue = settings.queue ? <span>{session.queuedCount || 0} queued</span> : null
  const backgroundTasks = tasks ? <BackgroundTasksStatus onOpen={onOpenTasks} snapshot={tasks.snapshot} /> : null
  const pills = (
    <>
      {phone ? <>{backgroundTasks}{status}{queue}</> : null}
      {settings.computer ? (
        <span className={`web-statusline__computer session-item--tone-${computerTone(session.computerId)}`}>
          {session.computerName}
        </span>
      ) : null}
      {settings.provider ? (
        <span className="web-statusline__provider">
          {providerName(session.provider)}
          {executionModeName(session.executionMode) ? ` · ${executionModeName(session.executionMode)}` : ''}
        </span>
      ) : null}
      {settings.path ? <span>{shortPath(session.cwd)}</span> : null}
      {phone ? null : <>{status}{queue}{backgroundTasks}</>}
      {settings.sessionId ? <span>{session.id.slice(0, 8)}</span> : null}
      {settings.mode && session.runtime?.mode ? <span>{session.runtime.mode}</span> : null}
      {settings.permissions && session.runtime?.allowAllPermissions !== undefined ? (
        <span>{session.runtime.allowAllPermissions ? 'allow all' : 'ask'}</span>
      ) : null}
      {settings.update && session.runtime?.updateAvailable ? (
        <span className="web-statusline__update" data-testid="web-statusline-update">
          v{session.runtime.updateAvailable} available · run /update
        </span>
      ) : null}
    </>
  )

  return phone ? <PhoneStatusline key={sessionKey(session)}>{pills}</PhoneStatusline>
    : <div className="web-statusline" data-testid="web-statusline">{pills}</div>
}
