import type { ConfigureRuntimeInput, RuntimeModelOption, SessionRuntimeInfo } from './contracts.js'

/**
 * How a terminal session takes a runtime change: `in-place` switches the
 * model in its running Copilot, `restart` relaunches it. A model change is
 * made in place only while the conversation's size is known and fits the new
 * model's window; otherwise Copilot could stop on a compact-before-switching
 * dialog, which the app never answers.
 */
export type RuntimeChangeKind = 'none' | 'in-place' | 'restart'

type ContextTier = ConfigureRuntimeInput['contextTier']

function currentMode(current: SessionRuntimeInfo | undefined): string {
  return current?.mode || 'interactive'
}

function currentTier(current: SessionRuntimeInfo | undefined): ContextTier {
  return current?.contextTier === 'long_context' ? 'long_context' : 'default'
}

/** The size Copilot keeps when only the model changes. */
function predictedTier(current: SessionRuntimeInfo | undefined, target: RuntimeModelOption): ContextTier {
  return currentTier(current) === 'long_context' && target.contextTiers.includes('long_context')
    ? 'long_context'
    : 'default'
}

/** Whether the conversation is known to fit a window `target` offers. */
function fitsWindow(current: SessionRuntimeInfo | undefined, target: RuntimeModelOption): boolean {
  const used = current?.contextTokens
  const windows = target.contextTiers.map((tier) => target.contextTokenLimits?.[tier] ?? 0)
  return typeof used === 'number' && windows.some((limit) => limit > 0 && used <= limit)
}

function defaultEffort(target: RuntimeModelOption, input: ConfigureRuntimeInput): boolean {
  return input.reasoningEffort === undefined || target.reasoningEfforts.length === 0 ||
    input.reasoningEffort === target.defaultReasoningEffort
}

export function terminalRuntimeChangeKind(
  current: SessionRuntimeInfo | undefined,
  target: RuntimeModelOption,
  input: ConfigureRuntimeInput,
): RuntimeChangeKind {
  const mode = input.mode || currentMode(current)
  if (input.model === current?.model) {
    return input.reasoningEffort === current.reasoningEffort && input.contextTier === currentTier(current) &&
      mode === currentMode(current)
      ? 'none'
      : 'restart'
  }
  return defaultEffort(target, input) && mode === currentMode(current) &&
    input.contextTier === predictedTier(current, target) && fitsWindow(current, target)
    ? 'in-place'
    : 'restart'
}

const capitalized = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

/** What makes a change a restart, as the first words of its consequence line. */
export function restartReason(
  current: SessionRuntimeInfo | undefined,
  target: RuntimeModelOption,
  input: ConfigureRuntimeInput,
): string {
  const sameModel = input.model === current?.model
  const effortChanged = sameModel ? input.reasoningEffort !== current.reasoningEffort : !defaultEffort(target, input)
  if (effortChanged) {
    const effort = input.reasoningEffort ?? target.defaultReasoningEffort
    return effort ? `${capitalized(effort)} effort` : 'Default effort'
  }
  const mode = input.mode || currentMode(current)
  if (mode !== currentMode(current)) return `${capitalized(mode)} mode`
  const tier = sameModel ? currentTier(current) : predictedTier(current, target)
  if (input.contextTier !== tier) return input.contextTier === 'long_context' ? 'Long context' : 'Default context'
  return ''
}
