import { useEffect, useId, useRef, useState } from 'react'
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
  modelSwitch = false,
  onClose,
  onConfigured,
}: {
  open: boolean
  session?: ManagedSession
  /** The computer queues `/model <id>` for a model-only change (`switchesModelInPlace`). */
  modelSwitch?: boolean
  onClose: () => void
  onConfigured: (session: ManagedSession, announcement?: string) => void
}) {
  const [options, setOptions] = useState<RuntimeOptions>()
  const [configuration, setConfiguration] = useState<ConfigureRuntimeInput>()
  const [initial, setInitial] = useState<ConfigureRuntimeInput>()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  // The latest information wins: the status read with the options counts
  // until the session's own status changes.
  const [loadedStatus, setLoadedStatus] = useState<ManagedSession['status']>()
  // A model picked by the user; until then the form follows the live model.
  const [picked, setPicked] = useState(false)
  const computerId = session?.computerId
  const sessionId = session?.id
  const sessionStatus = session?.status
  const lastStatus = useRef(sessionStatus)
  const statusChanges = useRef(0)
  const liveModel = session?.runtime?.model
  const followedModel = useRef(liveModel)
  const runtimeStatus = loadedStatus ?? sessionStatus
  // The model the session is on: read with the options, then followed live.
  const [currentModelId, setCurrentModelId] = useState<string>()
  // Copilot's own /model switches a terminal session in place.
  const switchable =
    modelSwitch && session?.provider !== 'claude' && session?.executionMode === 'tmux'
  const lineId = useId()

  useEffect(() => {
    if (lastStatus.current === sessionStatus) return
    lastStatus.current = sessionStatus
    statusChanges.current += 1
    setLoadedStatus(undefined)
  }, [sessionStatus])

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
    setPicked(false)
    setError(undefined)
    const changes = statusChanges.current
    void getRuntimeOptions(computerId, sessionId)
      .then((loaded) => {
        if (!active) {
          return
        }
        const current = loaded.models.find((entry) => entry.id === loaded.current.model)
        const model = current || loaded.models[0]
        setOptions(loaded)
        setCurrentModelId(loaded.current.model)
        // An answer older than a status change is no news of the status.
        if (loaded.status && statusChanges.current === changes) {
          setLoadedStatus(loaded.status)
        }
        if (model) {
          // A model not in the catalog is shown as what /model to the
          // fallback would give, which is a change.
          const known = current && isRuntimeReasoningEffort(loaded.current.reasoningEffort) &&
            model.reasoningEfforts.includes(loaded.current.reasoningEffort)
            ? loaded.current.reasoningEffort
            : undefined
          const loadedConfiguration: ConfigureRuntimeInput = {
            model: model.id,
            reasoningEffort:
              known ??
              (switchable ? model.defaultReasoningEffort : model.reasoningEfforts[0]),
            contextTier: !current && switchable
              ? slashModelContextTier(model)
              : loaded.current.contextTier === 'long_context' &&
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
  }, [computerId, open, sessionId, switchable])

  // A model switched while the dialog is open: an edit without a pick of its
  // own applies to that model, not the one the dialog opened on.
  useEffect(() => {
    if (!open || !options || !initial || !configuration) {
      followedModel.current = liveModel
      return
    }
    if (liveModel === undefined || liveModel === followedModel.current) return
    followedModel.current = liveModel
    setCurrentModelId(liveModel)
    const model = options.models.find((entry) => entry.id === liveModel)
    if (picked || !model) return
    const live = session?.runtime
    const effort = (value: unknown) => isRuntimeReasoningEffort(value) && model.reasoningEfforts.includes(value)
      ? value
      : undefined
    const tier = (value: unknown) => value === 'long_context' && model.contextTiers.includes('long_context')
      ? 'long_context' as const
      : 'default' as const
    const followed: ConfigureRuntimeInput = {
      model: model.id,
      reasoningEffort: effort(live?.reasoningEffort) ??
        (switchable ? model.defaultReasoningEffort : model.reasoningEfforts[0]),
      contextTier: tier(live?.contextTier),
      mode: initial.mode,
    }
    setInitial(followed)
    setConfiguration({
      ...configuration,
      model: model.id,
      reasoningEffort: configuration.reasoningEffort === initial.reasoningEffort
        ? followed.reasoningEffort
        : effort(configuration.reasoningEffort) ?? followed.reasoningEffort,
      contextTier: configuration.contextTier === initial.contextTier
        ? followed.contextTier
        : tier(configuration.contextTier),
    })
  }, [configuration, initial, liveModel, open, options, picked, session?.runtime, switchable])

  if (!open || !session) {
    return null
  }
  const targetSession = session

  const selectedModel = options?.models.find(
    (model) => model.id === configuration?.model,
  )
  const queued = session.queuedPrompts || []
  const currentModel = options?.models.find((model) => model.id === currentModelId)
  const plan =
    switchable && options && configuration && initial && selectedModel
      ? changePlan({
          configuration,
          initial,
          currentKnown: Boolean(currentModel),
          current: currentModel?.name ?? currentModelId,
          model: selectedModel,
          working: runtimeStatus !== 'idle',
          queued: queued.filter(
            (prompt) => !(prompt.command && isModelSwitchCommand(prompt.content)),
          ).length,
          // The last one decides which model the session ends on.
          waitingSwitch: queued.findLast(
            (prompt) => prompt.command && isModelSwitchCommand(prompt.content),
          )?.content.trim(),
          contextTokens: largerKnown(
            session.runtime?.contextTokens,
            options.current.contextTokens,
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
          plan.queued
            ? `Model change queued: ${selectedModel.name}.`
            : `Switching to ${selectedModel.name}.`,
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
                setPicked(true)
                if (switchable) {
                  // What /model gives: the model's own defaults.
                  setConfiguration(
                    model.id === initial?.model
                      ? { ...initial, mode: configuration.mode }
                      : {
                          model: model.id,
                          reasoningEffort: model.defaultReasoningEffort,
                          contextTier: slashModelContextTier(model),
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
                : plan.kind === 'restart'
                  ? 'Apply'
                  : queued.length > 0
                    ? 'Apply after the queue'
                    : runtimeStatus !== 'idle'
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

/**
 * The context size Copilot's `/model` leaves: the new model's long window
 * when it offers one, as Copilot 1.0.129 does even from a standard session.
 */
function slashModelContextTier(model: RuntimeModelOption): 'default' | 'long_context' {
  return model.contextTiers.includes('long_context') ? 'long_context' : 'default'
}

/** How a terminal Copilot session takes the chosen settings, and the line that says so. */
function changePlan(input: Parameters<typeof settingsPlan>[0]): ChangePlan {
  const plan = settingsPlan(input)
  return input.currentKnown || !input.current
    ? plan
    : { ...plan, line: `Now on ${input.current}, which this list doesn’t offer. ${plan.line}` }
}

function settingsPlan({
  configuration,
  initial,
  currentKnown,
  current,
  model,
  working,
  queued,
  waitingSwitch,
  contextTokens,
}: {
  configuration: ConfigureRuntimeInput
  initial: ConfigureRuntimeInput
  currentKnown: boolean
  /** The current model's name, or its id when the catalog lacks it. */
  current?: string
  model: RuntimeModelOption
  working: boolean
  /** Queued messages, not counting a waiting `/model`. */
  queued: number
  waitingSwitch?: string
  contextTokens?: number
}): ChangePlan {
  const modelChanged = configuration.model !== initial.model || !currentKnown
  const restarts = [
    configuration.reasoningEffort !==
      (modelChanged ? model.defaultReasoningEffort : initial.reasoningEffort) && 'effort',
    configuration.contextTier !== (modelChanged ? slashModelContextTier(model) : initial.contextTier) &&
      'the context size',
    configuration.mode !== initial.mode && 'the agent mode',
  ].filter((entry): entry is string => Boolean(entry))
  const stay = waitingSwitch
    ? `${waitingSwitch} is waiting in the queue. Remove it there to stay on ${current ?? 'the current model'}.`
    : undefined
  if ((!modelChanged && restarts.length === 0) ||
      (restarts.length === 0 && waitingSwitch === `/model ${configuration.model}`)) {
    return {
      kind: 'none',
      line: stay ?? 'Pick another model to switch without a restart.',
    }
  }
  const restart = working
    ? 'restarts Copilot, so it applies only while idle. The conversation is kept.'
    : 'restarts Copilot now. The conversation is kept.'
  if (restarts.length > 0) {
    return {
      kind: 'restart',
      line:
        `Changing ${restarts[0]} ${restart}` +
        (modelChanged
          ? ` Change only the model to switch ${
            queued > 0 || waitingSwitch ? 'after the queue' : working ? 'after this turn' : 'without a restart'
          }.`
          : '') +
        (stay ? ` ${stay}` : ''),
    }
  }
  // Weighed against the standard window, the smallest /model can leave:
  // Copilot would stop on its compact dialog and hold the queue behind it.
  const limit = model.contextTokenLimits?.default
  if (contextTokens === undefined || limit === undefined || contextTokens > limit) {
    return {
      kind: 'restart',
      line: `This conversation may not fit ${model.name}, so the change ${
        working ? 'restarts Copilot and applies only while idle. The conversation is kept.' : restart
      }` + (stay ? ` ${stay}` : ''),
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
  const long = slashModelContextTier(model) === 'long_context' ? ', and the context becomes its long window' : ''
  const effort = model.defaultReasoningEffort
    ? ` Effort becomes ${model.defaultReasoningEffort}, this model’s default${long}.`
    : model.reasoningEfforts.length > 0
      ? ` Effort becomes this model’s own default${long}.`
      : long ? ' The context becomes its long window.' : ''
  const waiting = waitingSwitch
    ? ` ${waitingSwitch} is waiting in the queue; this one runs after it.`
    : ''
  return {
    kind: 'switch',
    queued: working || queued > 0 || Boolean(waitingSwitch),
    line: `Switches ${when}without a restart.${effort}${waiting}`,
  }
}

// The conversation only grows while the dialog is open.
function largerKnown(live?: number, opening?: number): number | undefined {
  return live === undefined ? opening : opening === undefined ? live : Math.max(live, opening)
}
