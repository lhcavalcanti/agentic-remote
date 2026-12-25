import type { ComposerProps } from './types'

/** The runtime change queued for when the agent is free, with what can be done about it. */
export function PendingRuntimeRow({
  selected,
  attachedBackgroundTasks = 0,
  pendingRuntimeBusy,
  onCancelPendingRuntime,
}: ComposerProps) {
  const pending = selected.pendingRuntime
  if (!pending) return null
  // The ids the session record carries; the runtime dialog shows catalog names.
  const name = (model: string | undefined) => model || 'Current model'
  // Typed as /model: only Copilot's log settles it now, so it can't be cancelled.
  const switching = pending.typedAt !== undefined
  const waitsForBackgroundWork = Boolean(pending.restart) && attachedBackgroundTasks > 0
  return (
    <div className="queued-edit-banner">
      <span role="status">
        {name(selected.runtime?.model)} → {name(pending.model)}
        {switching
          ? ' · Switching…'
          : waitsForBackgroundWork
            ? ' after the background work ends'
            : pending.restart ? ' · Restarts when idle' : ' after this turn'}
      </span>
      {switching ? null : (
        <button
          aria-label="Cancel the queued model change"
          className="queued-edit-banner__save"
          disabled={pendingRuntimeBusy}
          onClick={onCancelPendingRuntime}
          type="button"
        >
          Cancel
        </button>
      )}
    </div>
  )
}
