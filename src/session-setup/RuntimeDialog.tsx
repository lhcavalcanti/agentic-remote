import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  ConfigureRuntimeInput,
  ManagedSession,
  RuntimeModelOption,
  RuntimeOptions,
  SessionRuntimeInfo,
} from '../../shared/contracts'
import { isModelSwitchCommand, modelSwitchTarget } from '../../shared/queued-commands'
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
  // Only what the user changed; the form is the session's settings with these on top.
  const [edits, setEdits] = useState<Partial<ConfigureRuntimeInput>>({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string>()
  const computerId = session?.computerId
  const sessionId = session?.id
  const sessionStatus = session?.status
  // The latest information wins: what the options answer said of a field
  // counts until the session's own value moves, and stays overruled after.
  const changes = useChanges({ status: sessionStatus, ...session?.runtime })
  const changesNow = useRef(changes)
  // The change counts when the options were asked for.
  const [asked, setAsked] = useState<Changes>()
  const [loadedStatus, setLoadedStatus] = useState<ManagedSession['status']>()
  const runtimeStatus =
    loadedStatus && (asked?.status ?? 0) === (changes.status ?? 0) ? loadedStatus : sessionStatus
  // A queued /model waits in error like every row, so a session in error
  // restarts for a model change; the plan still says what Apply does.
  const switchable = modelSwitch && runtimeStatus !== 'error'
  // Only a turn in progress holds a change back; the hub takes one in error.
  const working = runtimeStatus === 'running' || runtimeStatus === 'waiting'
  const lineId = useId()

  useEffect(() => {
    changesNow.current = changes
  })

  // Loaded once per opening, so a turn starting or ending keeps the pick.
  useEffect(() => {
    if (!open || !computerId || !sessionId) {
      return
    }
    let active = true
    setLoading(true)
    setOptions(undefined)
    setEdits({})
    setLoadedStatus(undefined)
    setError(undefined)
    const changesAsked = changesNow.current
    void getRuntimeOptions(computerId, sessionId)
      .then((loaded) => {
        if (!active) {
          return
        }
        setOptions(loaded)
        setAsked(changesAsked)
        setLoadedStatus(loaded.status)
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

  // Read on every render, so a late answer or a switch that lands can't
  // leave the form on a model the session has left.
  const current = options ? latestRuntime(options.current, session.runtime, asked, changes) : undefined
  const currentModelId = current?.model
  const currentModel = options?.models.find((model) => model.id === currentModelId)
  const base = options && current ? baseSettings(options.models, current, switchable) : undefined
  const configuration = options && base ? shownSettings(options.models, base, edits, switchable) : undefined
  const selectedModel = options?.models.find(
    (model) => model.id === configuration?.model,
  )
  const queued = session.queuedPrompts || []
  // Copilot's queue waits for a failed message to be retried or dismissed.
  const blocked = Boolean(session.failedPrompt) ||
    (session.queueState?.state === 'error' && session.queueState.promptId === queued[0]?.id)
  const lastSwitch = queued.findLast(
    (prompt) => prompt.command && isModelSwitchCommand(prompt.content),
  )
  const plan =
    modelSwitch && options && configuration && base && selectedModel
      ? changePlan({
          restartsModel: !switchable,
          configuration,
          base,
          currentKnown: Boolean(currentModel),
          current: currentModel?.name ?? currentModelId,
          model: selectedModel,
          working,
          blocked,
          queued: queued.filter(
            (prompt) => !(prompt.command && isModelSwitchCommand(prompt.content)),
          ).length,
          // The last one decides which model the session ends on.
          waitingModel: lastSwitch && modelSwitchTarget(lastSwitch.content),
          waitingSwitches: queued.filter(
            (prompt) => prompt.command && isModelSwitchCommand(prompt.content),
          ).length,
          contextTokens: current?.contextTokens,
          contextEstimated: current?.contextEstimated,
        })
      : undefined
  // Without the capability, settings change only while idle, as before it.
  const canApply = plan
    ? plan.kind !== 'none' && !(plan.kind === 'restart' && working)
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
        // Only what this Apply changed speaks, not an older failure or row.
        const queuedBefore = new Set(queued.map((prompt) => prompt.id))
        const failedBefore = targetSession.failedPrompt?.failedAt
        const returned = await executeCommand(targetSession.computerId, targetSession.id, {
          command: `/model ${selectedModel.id}`,
          enqueue: true,
        })
        // Said as the hub did it: still in the queue, or sent. Copilot's own
        // answer, a refusal too, is in the conversation, and a failure speaks
        // through the session's own message.
        const isThis = (content?: string) =>
          content !== undefined && modelSwitchTarget(content) === selectedModel.id
        const row = returned.queuedPrompts?.find(
          (prompt) => !queuedBefore.has(prompt.id) && prompt.command && isThis(prompt.content),
        )
        // A row this Apply added decides alone; an older one failing meanwhile
        // doesn't silence it.
        const failed = row
          ? returned.queueState?.state === 'error' && returned.queueState.promptId === row.id
          : returned.failedPrompt?.failedAt !== failedBefore && isThis(returned.failedPrompt?.content)
        const waits = row !== undefined
        if (failed) {
          onConfigured(returned)
        } else {
          onConfigured(
            returned,
            waits
              ? `Model change queued: ${selectedModel.name}.`
              : `Model change sent: ${selectedModel.name}.`,
          )
        }
        return
      }
      onConfigured(
        await configureRuntime(
          targetSession.computerId,
          targetSession.id,
          // The hub refuses settings based on a model the session has left;
          // an older node's schema may not know the field.
          modelSwitch && currentModelId ? { ...configuration, baseModel: currentModelId } : configuration,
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
                // On a computer with /model, picking the session's model undoes
                // the pick, so the form follows the session again.
                if (modelSwitch && model.id === base?.model) {
                  setEdits({ mode: edits.mode })
                  return
                }
                // A new model starts from its own defaults; only the mode
                // (and, without /model, the context) carries over.
                setEdits({
                  model: model.id,
                  contextTier: switchable ? undefined : configuration.contextTier,
                  mode: edits.mode,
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
                    setEdits({ ...edits, reasoningEffort: event.target.value })
                  } else if (!event.target.value) {
                    setEdits({ ...edits, reasoningEffort: undefined })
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
                setEdits({
                  ...edits,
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
                setEdits({
                  ...edits,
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
          {error ? <p className="form-error" role="alert">{error}</p> : null}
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
                  : queued.length > 0 || blocked
                    ? 'Apply after the queue'
                    : working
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
  | { kind: 'switch'; line: string }
  | { kind: 'restart'; line: string }

/**
 * The context size Copilot's `/model` leaves: the new model's long window
 * when it offers one, as Copilot 1.0.129 does even from a standard session.
 */
function slashModelContextTier(model: RuntimeModelOption): 'default' | 'long_context' {
  return model.contextTiers.includes('long_context') ? 'long_context' : 'default'
}

/** A newly picked model's settings: what `/model` gives, or today's restart defaults. */
function pickedDefaults(
  model: RuntimeModelOption,
  base: ConfigureRuntimeInput,
  switchable: boolean,
): ConfigureRuntimeInput {
  return switchable
    ? {
        model: model.id,
        reasoningEffort: model.defaultReasoningEffort,
        contextTier: slashModelContextTier(model),
        mode: base.mode,
      }
    : {
        model: model.id,
        reasoningEffort: model.reasoningEfforts[0],
        contextTier: base.contextTier,
        mode: base.mode,
      }
}

type Changes = Record<string, number>

/**
 * How often each value has changed since the dialog mounted. A value that
 * goes away and comes back has still moved.
 */
function useChanges(values: Record<string, unknown>): Changes {
  const [seen, setSeen] = useState({ values, changes: {} as Changes })
  const keys = new Set([...Object.keys(seen.values), ...Object.keys(values)])
  const moved = [...keys].filter((key) => !Object.is(seen.values[key], values[key]))
  if (moved.length === 0) {
    return seen.changes
  }
  const changes = { ...seen.changes }
  for (const key of moved) {
    changes[key] = (changes[key] ?? 0) + 1
  }
  setSeen({ values, changes })
  return changes
}

/**
 * The newer value of each field: the session's own once it has moved since
 * the options were asked for, even to nothing, otherwise the options' answer
 * (or the session's where the answer has none, except the conversation's size).
 */
function latestRuntime(
  answer: SessionRuntimeInfo,
  live: SessionRuntimeInfo | undefined,
  asked: Changes | undefined,
  changes: Changes,
): SessionRuntimeInfo {
  const latest = <K extends keyof SessionRuntimeInfo>(key: K, answerOnly = false): SessionRuntimeInfo[K] =>
    (changes[key] ?? 0) !== (asked?.[key] ?? 0)
      ? live?.[key]
      : answerOnly ? answer[key] : answer[key] ?? live?.[key]
  return {
    model: latest('model'),
    reasoningEffort: latest('reasoningEffort'),
    contextTier: latest('contextTier'),
    mode: latest('mode'),
    // The session's older count doesn't stand in for one the answer leaves out.
    contextTokens: latest('contextTokens', true),
    contextEstimated: latest('contextEstimated', true),
  }
}

/**
 * The session's settings as the untouched form shows them. A model not in
 * the catalog is shown as what a pick of the fallback would give.
 */
function baseSettings(
  models: RuntimeModelOption[],
  runtime: SessionRuntimeInfo,
  switchable: boolean,
): ConfigureRuntimeInput | undefined {
  const current = models.find((entry) => entry.id === runtime.model)
  const model = current ?? models[0]
  if (!model) {
    return undefined
  }
  const effort = runtime.reasoningEffort
  const tier = runtime.contextTier
  const mode = runtime.mode
  const settings: ConfigureRuntimeInput = {
    model: model.id,
    reasoningEffort: model.reasoningEfforts[0],
    contextTier: tier === 'long_context' && model.contextTiers.includes('long_context')
      ? 'long_context'
      : 'default',
    mode: mode === 'plan' || mode === 'autopilot' ? mode : 'interactive',
  }
  const defaults = pickedDefaults(model, settings, switchable)
  return {
    ...settings,
    reasoningEffort:
      (current || !switchable) && isRuntimeReasoningEffort(effort) && model.reasoningEfforts.includes(effort)
        ? effort
        : defaults.reasoningEffort,
    contextTier: current ? settings.contextTier : defaults.contextTier,
  }
}

/** The form: the session's settings, or a picked model's, with the user's edits on top. */
function shownSettings(
  models: RuntimeModelOption[],
  base: ConfigureRuntimeInput,
  edits: Partial<ConfigureRuntimeInput>,
  switchable: boolean,
): ConfigureRuntimeInput | undefined {
  const model = models.find((entry) => entry.id === (edits.model ?? base.model))
  if (!model) {
    return undefined
  }
  // With /model, picking the session's model again restores its settings.
  const start = edits.model === undefined || (switchable && model.id === base.model)
    ? base
    : pickedDefaults(model, base, switchable)
  const effortEdited = 'reasoningEffort' in edits && (
    edits.reasoningEffort === undefined
      ? switchable && !model.defaultReasoningEffort
      : model.reasoningEfforts.includes(edits.reasoningEffort)
  )
  return {
    model: model.id,
    reasoningEffort: effortEdited ? edits.reasoningEffort : start.reasoningEffort,
    contextTier: edits.contextTier && model.contextTiers.includes(edits.contextTier)
      ? edits.contextTier
      : model.contextTiers.includes(start.contextTier) ? start.contextTier : 'default',
    mode: edits.mode ?? start.mode,
  }
}

/** How a terminal Copilot session takes the chosen settings, and the line that says so. */
function changePlan(input: Parameters<typeof settingsPlan>[0]): ChangePlan {
  const plan = settingsPlan(input)
  const unknown = input.currentKnown
    ? ''
    : input.current
      ? `Now on ${input.current}, which this list doesn’t offer. `
      : `The current model isn’t known; this sets ${input.model.name}. `
  // A blocked queue comes first, once; a switch says it in its timing.
  const failed = 'The queue is waiting on a message that failed'
  const lead = !input.blocked
    ? ''
    : plan.kind === 'switch'
      ? `${failed}; this switches after ${input.queued > 0 || input.waitingModel ? 'the queue' : 'it'}, without a restart. `
      : `${failed}. `
  return { ...plan, line: `${lead}${unknown}${plan.line}`.trim() }
}

function settingsPlan({
  restartsModel = false,
  configuration,
  base,
  currentKnown,
  current,
  model,
  working,
  blocked = false,
  queued,
  waitingModel,
  waitingSwitches = 0,
  contextTokens,
  contextEstimated = false,
}: {
  /** A model change restarts too (a session in error). */
  restartsModel?: boolean
  configuration: ConfigureRuntimeInput
  /** The session's settings, as the form shows them untouched. */
  base: ConfigureRuntimeInput
  currentKnown: boolean
  /** The current model's name, or its id when the catalog lacks it. */
  current?: string
  model: RuntimeModelOption
  /** A turn is in progress. */
  working: boolean
  /** The queue waits on a failed message. */
  blocked?: boolean
  /** Queued messages, not counting a waiting `/model`. */
  queued: number
  /** The model the last waiting `/model` switches to. */
  waitingModel?: string
  waitingSwitches?: number
  contextTokens?: number
  contextEstimated?: boolean
}): ChangePlan {
  const waitingSwitch = waitingModel && `/model ${waitingModel}`
  const modelChanged = configuration.model !== base.model || !currentKnown
  const restarts = [
    restartsModel && modelChanged && 'the model',
    configuration.reasoningEffort !==
      (modelChanged ? model.defaultReasoningEffort : base.reasoningEffort) && 'effort',
    configuration.contextTier !== (modelChanged ? slashModelContextTier(model) : base.contextTier) &&
      'the context size',
    configuration.mode !== base.mode && 'the agent mode',
  ].filter((entry): entry is string => Boolean(entry))
  // With several waiting, removing one would not keep the session where it is.
  const stay = !waitingSwitch
    ? undefined
    : waitingSwitches > 1
      ? `${waitingSwitches} model switches are waiting in the queue; the last one is ${waitingSwitch}.`
      : `${waitingSwitch} is waiting in the queue. Remove it there to stay on ${current ?? 'the current model'}.`
  // What a restart change leaves, a waiting /model changes again after it.
  const again = !waitingSwitch
    ? undefined
    : waitingSwitches > 1
      ? `${waitingSwitches} model switches are waiting in the queue and change the model again after this; ` +
        `the last one is ${waitingSwitch}.`
      : waitingModel === configuration.model
        ? `${waitingSwitch} runs after this and may change these settings again. Remove it to keep them.`
        : `${waitingSwitch} runs after this and changes the model again. Remove it to keep ${model.name}.`
  const sizeUnknown = contextTokens === undefined
  if ((!modelChanged && restarts.length === 0) ||
      (restarts.length === 0 && waitingModel === configuration.model)) {
    return {
      kind: 'none',
      line: stay ?? (restartsModel
        ? 'A change restarts Copilot. The conversation is kept.'
        : sizeUnknown
          ? 'The conversation’s size isn’t known yet, so a model change restarts Copilot.'
          : 'Pick another model to switch without a restart.'),
    }
  }
  const restart = working
    ? 'restarts Copilot, so it applies only while idle. The conversation is kept.'
    : 'restarts Copilot now. The conversation is kept.'
  // Weighed against the standard window, the smallest /model can leave:
  // Copilot would stop on its compact dialog and hold the queue behind it.
  // An estimate gets a quarter of room.
  const limit = model.contextTokenLimits?.default
  const fits = contextTokens !== undefined && limit !== undefined &&
    (contextEstimated ? contextTokens * 1.25 : contextTokens) <= limit
  if (restarts.length > 0) {
    return {
      kind: 'restart',
      line:
        `Changing ${restarts[0]} ${restart}` +
        (modelChanged && fits && !blocked && !restartsModel && waitingModel !== configuration.model
          ? ` Change only the model to switch ${
            queued > 0 || waitingSwitch ? 'after the queue' : working ? 'after this turn' : 'without a restart'
          }.`
          : '') +
        (again ? ` ${again}` : ''),
    }
  }
  if (!fits) {
    return {
      kind: 'restart',
      line: (sizeUnknown
        ? `The conversation’s size isn’t known yet, so this restarts Copilot${
          working ? ' and applies only while idle' : ''
        }. The conversation is kept.`
        : `This conversation may not fit ${model.name}, so the change ${
          working ? 'restarts Copilot and applies only while idle. The conversation is kept.' : restart
        }`) + (again ? ` ${again}` : ''),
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
  const waiting = !waitingSwitch
    ? ''
    : waitingSwitches > 1
      ? ` ${waitingSwitches} model switches are waiting in the queue, the last to ${waitingModel}; this one runs after them.`
      : ` ${waitingSwitch} is waiting in the queue; this one runs after it.`
  // Kept to about three sentences when several things need saying.
  const crowded = [blocked, Boolean(waitingSwitch), !currentKnown].filter(Boolean).length >= 3
  return {
    kind: 'switch',
    // A blocked queue's timing leads the line; changePlan says it.
    line: `${blocked ? '' : `Switches ${when}without a restart.`}${crowded ? '' : effort}${waiting}`.trim(),
  }
}
