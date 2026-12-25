import type { ComposerProps } from './types'

/** The runtime change queued for when the agent is free, with what can be done about it. */
export function PendingRuntimeRow({
  selected,
  runtimeModelNames,
  attachedBackgroundTasks = 0,
  foregroundTurnActive,
  pendingRuntimeBusy,
  onCancelPendingRuntime,
  onApplyPendingRuntimeNow,
}: ComposerProps) {
  const pending = selected.pendingRuntime
  if (!pending) return null
  const name = (model: string | undefined) =>
    model ? runtimeModelNames?.[model] || model : 'Current model'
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
      {/* The server restarts only once the turn has ended and just the background work runs. */}
      {waitsForBackgroundWork && !foregroundTurnActive && !switching ? (
        <button
          className="queued-edit-banner__save"
          disabled={pendingRuntimeBusy}
          onClick={onApplyPendingRuntimeNow}
          type="button"
        >
          Restart now
        </button>
      ) : null}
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
