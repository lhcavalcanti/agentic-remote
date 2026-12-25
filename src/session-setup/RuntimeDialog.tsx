import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  AgentProviderCapability,
  ConfigureRuntimeInput,
  ManagedSession,
  RuntimeModelOption,
  RuntimeOptions,
  RuntimeReasoningEffort,
  SessionRuntimeInfo,
} from '../../shared/contracts'
import { restartReason, terminalRuntimeChangeKind } from '../../shared/runtime-change'
import { configureRuntime, getRuntimeOptions } from '../api'
import { DialogFrame } from '../components/DialogFrame'
import { providerName } from '../session-presentation'
import {
  contextSizeLabel,
  isRuntimeReasoningEffort,
} from './runtime-presentation'

/**
 * The session's effort when `model` offers it, else that model's default,
 * or none, which leaves it to the provider, when the model advertises none.
 */
function currentEffort(
  current: SessionRuntimeInfo,
  model: RuntimeModelOption,
): RuntimeReasoningEffort | undefined {
  return isRuntimeReasoningEffort(current.reasoningEffort) &&
    model.reasoningEfforts.includes(current.reasoningEffort)
    ? current.reasoningEffort
    : model.defaultReasoningEffort
}

/** What applying does to a terminal session, or nothing when it changes nothing. */
function terminalConsequence(
  current: SessionRuntimeInfo,
  model: RuntimeModelOption,
  input: ConfigureRuntimeInput,
  attachedBackgroundTasks: number,
): string | undefined {
  const kind = terminalRuntimeChangeKind(current, model, input)
  if (kind === 'none') return undefined
  const effort = input.reasoningEffort ?? model.defaultReasoningEffort
  if (kind === 'in-place') {
    if (model.reasoningEfforts.length === 0) return 'Switches without a restart.'
    return effort
      ? `Switches without a restart. Effort becomes ${effort}, this model's default.`
      : 'Switches without a restart. Effort becomes this model\'s own default.'
  }
  const subject = restartReason(current, model, input) || 'This change'
  const waits = attachedBackgroundTasks === 1
    ? ' It waits until 1 background task finishes.'
    : attachedBackgroundTasks > 1
      ? ` It waits until ${attachedBackgroundTasks} background tasks finish.`
      : ''
  return `${subject} needs a restart.${waits}`
}

export function RuntimeDialog({
  open,
  session,
  providerCapability,
  attachedBackgroundTasks = 0,
  onClose,
  onConfigured,
}: {
  open: boolean
  session?: ManagedSession
  providerCapability?: AgentProviderCapability
  /** Queued or running background tasks a relaunch would stop. */
  attachedBackgroundTasks?: number
  onClose: () => void
  onConfigured: (session: ManagedSession) => void
}) {
  const [options, setOptions] = useState<RuntimeOptions>()
  const [configuration, setConfiguration] = useState<ConfigureRuntimeInput>()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [runtimeStatus, setRuntimeStatus] =
    useState<ManagedSession['status']>()
  const computerId = session?.computerId
  const sessionId = session?.id
  const sessionStatus = session?.status

  useEffect(() => {
    if (!open || !computerId || !sessionId) {
      return
    }
    let active = true
    setLoading(true)
    setOptions(undefined)
    setConfiguration(undefined)
    setRuntimeStatus(sessionStatus)
    setError(undefined)
    void getRuntimeOptions(computerId, sessionId)
      .then((loaded) => {
        if (!active) {
          return
        }
        const model =
          loaded.models.find((entry) => entry.id === loaded.current.model) ||
          loaded.models[0]
        setOptions(loaded)
        setRuntimeStatus(loaded.status || sessionStatus)
        if (model) {
          setConfiguration({
            model: model.id,
            reasoningEffort: currentEffort(loaded.current, model),
            contextTier:
              loaded.current.contextTier === 'long_context' &&
              model.contextTiers.includes('long_context')
                ? 'long_context'
                : 'default',
            mode:
              loaded.current.mode === 'plan' ||
              loaded.current.mode === 'autopilot'
                ? loaded.current.mode
                : 'interactive',
          })
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : String(caught))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [computerId, open, sessionId, sessionStatus])

  if (!open || !session) {
    return null
  }
  const targetSession = session

  const selectedModel = options?.models.find(
    (model) => model.id === configuration?.model,
  )
  const queuesChange = Boolean(providerCapability?.supportsQueuedRuntimeChange)
  // A working agent takes the change where its queue would next drain.
  const queued = queuesChange &&
    (runtimeStatus === 'running' || runtimeStatus === 'waiting')
  const canApply = runtimeStatus === 'idle' || queued
  // A Copilot terminal that can take a change in place says which it will be.
  const explainsConsequence = queuesChange && session.provider !== 'claude' &&
    session.executionMode === 'tmux'
  const consequence = options && configuration && selectedModel && explainsConsequence
    ? terminalConsequence(options.current, selectedModel, configuration, attachedBackgroundTasks)
    : undefined

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!configuration) {
      return
    }
    if (!canApply) {
      setError('Runtime settings can only change while the session is idle')
      return
    }
    setSubmitting(true)
    setError(undefined)
    try {
      onConfigured(
        await configureRuntime(
          targetSession.computerId,
          targetSession.id,
          configuration,
        ),
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DialogFrame
      eyebrow={`${providerName(session.provider)} runtime`}
      onClose={onClose}
      title="Model and context"
    >
      {loading ? <p className="dialog-message">Loading runtime options…</p> : null}
      {!loading && options?.models.length === 0 ? (
        <p className="form-error">No runtime models are available.</p>
      ) : null}
      {configuration && selectedModel ? (
        <form onSubmit={submit}>
          <label className="field">
            <span>Model</span>
            <select
              className="dialog-select"
              onChange={(event) => {
                const model = options?.models.find(
                  (entry) => entry.id === event.target.value,
                )
                if (!model || !options) {
                  return
                }
                setConfiguration({
                  model: model.id,
                  // Back on the session's model, its own effort; else the new model's default.
                  reasoningEffort: model.id === options.current.model
                    ? currentEffort(options.current, model)
                    : model.defaultReasoningEffort,
                  contextTier: model.contextTiers.includes('long_context')
                    ? configuration.contextTier
                    : 'default',
                  mode: configuration.mode,
                })
              }}
              value={configuration.model}
            >
              {options?.models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </label>
          {selectedModel.reasoningEfforts.length > 0 ? (
            <label className="field">
              <span>Reasoning effort</span>
              <select
                className="dialog-select"
                onChange={(event) => {
                  if (event.target.value === '' || isRuntimeReasoningEffort(event.target.value)) {
                    setConfiguration({
                      ...configuration,
                      reasoningEffort: event.target.value || undefined,
                    })
                  }
                }}
                value={configuration.reasoningEffort ?? ''}
              >
                {/* A model that advertises no default leaves the effort to the provider. */}
                {selectedModel.defaultReasoningEffort ? null : <option value="">This model's own default</option>}
                {selectedModel.reasoningEfforts.map((effort) => (
                  <option key={effort} value={effort}>
                    {effort}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="field">
            <span>Context size</span>
            <select
              className="dialog-select"
              onChange={(event) =>
                setConfiguration({
                  ...configuration,
                  contextTier: event.target.value as
                    | 'default'
                    | 'long_context',
                })
              }
              value={configuration.contextTier}
            >
              {selectedModel.contextTiers.map((tier) => (
                <option key={tier} value={tier}>
                  {contextSizeLabel(selectedModel, tier)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Agent mode</span>
            <select
              className="dialog-select"
              onChange={(event) =>
                setConfiguration({
                  ...configuration,
                  mode: event.target.value as
                    | 'interactive'
                    | 'plan'
                    | 'autopilot',
                })
              }
              value={configuration.mode || 'interactive'}
            >
              <option value="interactive">Interactive</option>
              <option value="plan">Plan</option>
              <option value="autopilot">
                {session.provider === 'claude' ? 'Auto' : 'Autopilot'}
              </option>
            </select>
          </label>
          {explainsConsequence ? (
            // Kept in place, empty or not, so a change to the line is announced.
            <div role="status">
              {consequence ? (
                <p className="runtime-dialog__hint" data-testid="runtime-consequence">
                  {consequence}
                </p>
              ) : null}
            </div>
          ) : null}
          {session.provider === 'claude' ? (
            <p className="runtime-dialog__hint">
              Claude settings apply to the next turn.
              {queuesChange ? '' : ' Change settings only while the agent is idle.'}
            </p>
          ) : explainsConsequence ? null : (
            <p className="runtime-dialog__hint">
              Tmux sessions restart their Copilot pane with the same session ID.
              {queuesChange ? '' : ' Change settings only while the agent is idle.'}
            </p>
          )}
          {!canApply ? (
            <p className="form-error" role="status">
              Finish or stop the current response before changing runtime
              settings.
            </p>
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button
            className="primary-button dialog__submit"
            disabled={submitting || !canApply}
            type="submit"
          >
            {submitting
              ? 'Applying…'
              : queued
                ? 'Apply after this turn'
                : 'Apply runtime settings'}
          </button>
        </form>
      ) : null}
      {!loading && error && !configuration ? (
        <p className="form-error">{error}</p>
      ) : null}
    </DialogFrame>
  )
}
