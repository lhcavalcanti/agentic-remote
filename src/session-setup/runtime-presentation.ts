import type {
  AgentMode,
  AgentProvider,
  AgentProviderCapability,
  ComputerSummary,
  CreateSessionInput,
  ManagedSession,
  RuntimeModelOption,
  RuntimeReasoningEffort,
} from '../../shared/contracts'
import type { DefaultRuntimeSelection } from './types'

export function agentModeName(mode: AgentMode, provider: AgentProvider): string {
  return mode === 'plan'
    ? 'Plan'
    : mode === 'autopilot'
      ? provider === 'claude' ? 'Auto' : 'Autopilot'
      : 'Interactive'
}

/** Whether a model-only change goes in as a queued `/model <id>`, without a restart. */
export function switchesModelInPlace(
  session: Pick<ManagedSession, 'provider' | 'executionMode'> | undefined,
  capability: Pick<AgentProviderCapability, 'supportsModelSwitchCommand'> | undefined,
): boolean {
  return session?.provider !== 'claude' && session?.executionMode === 'tmux' &&
    capability?.supportsModelSwitchCommand === true
}

export function isRuntimeReasoningEffort(
  value: unknown,
): value is RuntimeReasoningEffort {
  return (
    value === 'low' ||
    value === 'medium' ||
    value === 'high' ||
    value === 'xhigh' ||
    value === 'max'
  )
}

export function computerProviders(
  computer: ComputerSummary | undefined,
): AgentProviderCapability[] {
  return (
    computer?.providers || [
      {
        id: 'copilot',
        name: 'GitHub Copilot',
        available: true,
        terminalBacked: true,
      },
    ]
  )
}

// Shared with the hub, whose refusals name a size as these menus do.
export { compactTokens, contextSizeLabel } from '../../shared/context-size'

export function normalizedRuntimeSelection(
  selection: DefaultRuntimeSelection,
  models: RuntimeModelOption[],
): DefaultRuntimeSelection | undefined {
  const modelId = selection.model.trim()
  if (!modelId) {
    return undefined
  }

  const model =
    models.find((candidate) => candidate.id === modelId) || models[0]
  if (!model) {
    return undefined
  }

  return {
    model: model.id,
    reasoningEffort:
      selection.reasoningEffort !== '' &&
      model.reasoningEfforts.includes(selection.reasoningEffort)
      ? selection.reasoningEffort
      : model.reasoningEfforts[0] || '',
    contextTier: model.contextTiers.includes(selection.contextTier)
      ? selection.contextTier
      : 'default',
    mode: selection.mode,
  }
}

/**
 * The runtime a new session starts with from a provider's New-session
 * setting: its model, once the provider's own list confirms it, with that
 * model's effort and context size, and its mode.
 */
export function newSessionRuntimeInput(
  selection: DefaultRuntimeSelection,
  models: RuntimeModelOption[] | undefined,
): Pick<CreateSessionInput, 'model' | 'reasoningEffort' | 'contextTier' | 'mode'> {
  const runtime = models ? normalizedRuntimeSelection(selection, models) : undefined
  const model = runtime?.model.trim()
  return {
    ...(model && runtime
      ? {
          model,
          ...(runtime.reasoningEffort ? { reasoningEffort: runtime.reasoningEffort } : {}),
          contextTier: runtime.contextTier,
        }
      : {}),
    ...(selection.mode ? { mode: selection.mode } : {}),
  }
}
