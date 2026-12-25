import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  ConfigureRuntimeInput,
  ManagedSession,
  RuntimeModelOption,
  RuntimeOptions,
} from '../../shared/contracts'
import { isModelSwitchCommand } from '../../shared/queued-commands'
import { configureRuntime, executeCommand, getRuntimeOptions } from '../api'
import { DialogFrame } from '../components/DialogFrame'
import { providerName } from '../session-presentation'
import {
  contextSizeLabel,
  isRuntimeReasoningEffort,
} from './runtime-presentation'

export function RuntimeDialog({
  open,
  session,
  onClose,
  onConfigured,
}: {
  open: boolean
  session?: ManagedSession
  onClose: () => void
  onConfigured: (session: ManagedSession, announcement?: string) => void
}) {
  const [options, setOptions] = useState<RuntimeOptions>()
  const [configuration, setConfiguration] = useState<ConfigureRuntimeInput>()
  const [initial, setInitial] = useState<ConfigureRuntimeInput>()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const [loadedStatus, setLoadedStatus] =
    useState<ManagedSession['status']>()
  const computerId = session?.computerId
  const sessionId = session?.id
  // The session's own status is live; the one read with the options is older.
  const runtimeStatus = session?.status ?? loadedStatus
  // Copilot's own /model switches a terminal session in place.
  const switchable =
    session?.provider !== 'claude' && session?.executionMode === 'tmux'
  const lineId = useId()

  // Loaded once per opening, so a turn starting or ending keeps the pick.
  useEffect(() => {
    if (!open || !computerId || !sessionId) {
      return
    }
    let active = true
    setLoading(true)
    setOptions(undefined)
    setConfiguration(undefined)
    setInitial(undefined)
    setLoadedStatus(undefined)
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
        setLoadedStatus(loaded.status)
        if (model) {
          const loadedConfiguration: ConfigureRuntimeInput = {
            model: model.id,
            reasoningEffort:
              isRuntimeReasoningEffort(loaded.current.reasoningEffort) &&
              model.reasoningEfforts.includes(
                loaded.current.reasoningEffort,
              )
                ? loaded.current.reasoningEffort
                : model.reasoningEfforts[0],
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
          }
          setConfiguration(loadedConfiguration)
          setInitial(loadedConfiguration)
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
  }, [computerId, open, sessionId])

  if (!open || !session) {
    return null
  }
  const targetSession = session

  const selectedModel = options?.models.find(
    (model) => model.id === configuration?.model,
  )
  const queued = session.queuedPrompts || []
  const plan =
    switchable && configuration && initial && selectedModel
      ? changePlan({
          configuration,
          initial,
          currentKnown: Boolean(options?.current.model),
          model: selectedModel,
          working: runtimeStatus !== 'idle',
          queued: queued.length,
          waitingSwitch: queued.find(
            (prompt) => prompt.command && isModelSwitchCommand(prompt.content),
          )?.content.trim(),
          contextTokens: largerKnown(
            session.runtime?.contextTokens,
            options?.current.contextTokens,
          ),
        })
      : undefined
  const canApply = plan
    ? plan.kind !== 'none' && !(plan.kind === 'restart' && runtimeStatus !== 'idle')
    : runtimeStatus === 'idle'

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!configuration || !canApply) {
      return
    }
    setSubmitting(true)
    setError(undefined)
    try {
      if (plan?.kind === 'switch' && selectedModel) {
        onConfigured(
          await executeCommand(targetSession.computerId, targetSession.id, {
            command: `/model ${selectedModel.id}`,
            enqueue: true,
          }),
          plan.queued ? `Model change queued: ${selectedModel.name}` : undefined,
        )
        return
      }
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
                if (!model) {
                  return
                }
                if (switchable) {
                  // What /model gives: the model's own defaults.
                  setConfiguration(
                    model.id === initial?.model
                      ? { ...initial, mode: configuration.mode }
                      : {
                          model: model.id,
                          reasoningEffort: model.defaultReasoningEffort,
                          contextTier: 'default',
                          mode: configuration.mode,
                        },
                  )
                  return
                }
                setConfiguration({
                  model: model.id,
                  reasoningEffort: model.reasoningEfforts[0],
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
                  if (isRuntimeReasoningEffort(event.target.value)) {
                    setConfiguration({
                      ...configuration,
                      reasoningEffort: event.target.value,
                    })
                  } else if (!event.target.value) {
                    setConfiguration({
                      ...configuration,
                      reasoningEffort: undefined,
                    })
                  }
                }}
                value={configuration.reasoningEffort ?? ''}
              >
                {switchable && !selectedModel.defaultReasoningEffort ? (
                  <option value="">This model’s own default</option>
                ) : null}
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
          {plan ? (
            <p className="runtime-dialog__hint" id={lineId} role="status">
              {plan.line}
            </p>
          ) : (
            <p className="runtime-dialog__hint">
              {session.provider === 'claude'
                ? 'Claude settings apply to the next turn. Change settings only while the agent is idle.'
                : 'Tmux sessions restart their Copilot pane with the same session ID. Change settings only while the agent is idle.'}
            </p>
          )}
          {!plan && runtimeStatus !== 'idle' ? (
            <p className="form-error" role="status">
              Finish or stop the current response before changing runtime
              settings.
            </p>
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button
            aria-describedby={plan ? lineId : undefined}
            className="primary-button dialog__submit"
            disabled={submitting || !canApply}
            type="submit"
          >
            {submitting
              ? 'Applying…'
              : !plan
                ? 'Apply runtime settings'
                : plan.kind === 'switch' && plan.queued
                  ? 'Apply after this turn'
                  : 'Apply'}
          </button>
        </form>
      ) : null}
      {!loading && error && !configuration ? (
        <p className="form-error">{error}</p>
      ) : null}
    </DialogFrame>
  )
}

type ChangePlan =
  | { kind: 'none'; line: string }
  | { kind: 'switch'; queued: boolean; line: string }
  | { kind: 'restart'; line: string }

/** How a terminal Copilot session takes the chosen settings, and the line that says so. */
function changePlan({
  configuration,
  initial,
  currentKnown,
  model,
  working,
  queued,
  waitingSwitch,
  contextTokens,
}: {
  configuration: ConfigureRuntimeInput
  initial: ConfigureRuntimeInput
  currentKnown: boolean
  model: RuntimeModelOption
  working: boolean
  queued: number
  waitingSwitch?: string
  contextTokens?: number
}): ChangePlan {
  const modelChanged = configuration.model !== initial.model || !currentKnown
  const restarts = [
    configuration.reasoningEffort !==
      (modelChanged ? model.defaultReasoningEffort : initial.reasoningEffort) && 'effort',
    configuration.contextTier !== (modelChanged ? 'default' : initial.contextTier) &&
      'the context size',
    configuration.mode !== initial.mode && 'the agent mode',
  ].filter((entry): entry is string => Boolean(entry))
  if (!modelChanged && restarts.length === 0) {
    return {
      kind: 'none',
      line: 'Pick another model to switch without a restart.',
    }
  }
  if (restarts.length > 0) {
    return {
      kind: 'restart',
      line:
        `Changing ${restarts[0]} restarts Copilot, so it applies only while idle. The conversation is kept.` +
        (modelChanged ? ' Change only the model to switch after this turn.' : ''),
    }
  }
  const limit = model.contextTokenLimits?.default
  // Copilot would stop on its compact dialog and hold the queue behind it.
  if (contextTokens === undefined || limit === undefined || contextTokens > limit) {
    return {
      kind: 'restart',
      line: `This conversation may not fit ${model.name}, so the change restarts Copilot and applies only while idle.`,
    }
  }
  const when =
    queued > 1
      ? `after the ${queued} queued messages, `
      : queued === 1
        ? 'after the queued message, '
        : working
          ? 'after this turn, '
          : ''
  const effort = model.defaultReasoningEffort
    ? ` Effort becomes ${model.defaultReasoningEffort}, this model’s default.`
    : model.reasoningEfforts.length > 0
      ? ' Effort becomes this model’s own default.'
      : ''
  const waiting = waitingSwitch
    ? ` ${waitingSwitch} is waiting in the queue; this one runs after it.`
    : ''
  return {
    kind: 'switch',
    queued: working || queued > 0,
    line: `Switches ${when}without a restart.${effort}${waiting}`,
  }
}

// The conversation only grows while the dialog is open.
function largerKnown(live?: number, opening?: number): number | undefined {
  return live === undefined ? opening : opening === undefined ? live : Math.max(live, opening)
}
