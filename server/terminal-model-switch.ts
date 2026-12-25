import type { SessionEvent } from '@github/copilot-sdk'
import type { PendingRuntimeChange, RuntimeModelOption } from '../shared/contracts.js'

type ContextTier = RuntimeModelOption['contextTiers'][number]

/** A model's prompt limits, in tokens, as the catalog lists them. */
export interface PromptLimits {
  default?: number
  long?: number
  maximum?: number
}

/**
 * What the log says the latest model change left the session running:
 * Copilot logs `session.model_change` and, right after it, a `session.info`
 * line such as "Model changed from … to … (medium) (936K context) for this
 * session".
 */
export interface LoggedRuntime {
  /** The `session.model_change` this is read from. */
  changeId: string
  /** When it was logged, in epoch ms. */
  at: number
  source?: string
  model?: string
  reasoningEffort?: string
  /** As logged, else the tier whose window is nearest the one named. */
  contextTier?: ContextTier
  /** That tier's limit, else the window named. */
  contextTokenLimit?: number
  /** The window as Copilot wrote it, such as "936K". */
  windowLabel?: string
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

// A background agent's events describe it, not the session.
function isSessionModelChange(event: SessionEvent): boolean {
  return event.type === 'session.model_change' && !record(event).agentId && !record(event.data).agentId
}

const CONTEXT_WINDOW = /\((\d+(?:\.\d+)?)([KM]) context\)/

/** The windows a model offers by tier, as the runtime records them. */
function tierWindows(limits: PromptLimits | undefined): Partial<Record<ContextTier, number>> {
  const standard = limits?.default || limits?.maximum
  return {
    ...(standard ? { default: standard } : {}),
    ...(limits?.long ? { long_context: limits.long } : {}),
  }
}

function nearestTier(windows: Partial<Record<ContextTier, number>>, tokens: number): ContextTier | undefined {
  let nearest: ContextTier | undefined
  for (const tier of ['default', 'long_context'] as const) {
    const limit = windows[tier]
    if (!limit) continue
    const current = nearest && windows[nearest]
    if (!current || Math.abs(limit - tokens) < Math.abs(current - tokens)) nearest = tier
  }
  return nearest
}

/**
 * The runtime the latest model change in `events` gives, or nothing when the
 * log has none. The transcript's runtime and a switch's confirmation both
 * read it from here, so they cannot disagree.
 */
export function runtimeFromLog(
  events: readonly SessionEvent[],
  limitsOf?: (model: string) => PromptLimits | undefined,
): LoggedRuntime | undefined {
  const index = events.findLastIndex(isSessionModelChange)
  return index < 0 ? undefined : runtimeOfChange(events, index, limitsOf)
}

/** The runtime the model change at `index` in `events` gives. */
function runtimeOfChange(
  events: readonly SessionEvent[],
  index: number,
  limitsOf?: (model: string) => PromptLimits | undefined,
): LoggedRuntime {
  const change = events[index]
  const data = record(change.data)
  const info = events.slice(index + 1).find((event) =>
    event.type === 'session.info' && event.parentId === change.id && record(event.data).infoType === 'model')
  const window = CONTEXT_WINDOW.exec(String(record(info?.data).message ?? ''))
  const windowTokens = window ? Number(window[1]) * (window[2] === 'M' ? 1_000_000 : 1_000) : undefined
  const model = typeof data.newModel === 'string' && data.newModel ? data.newModel : undefined
  const windows = tierWindows(model ? limitsOf?.(model) : undefined)
  const contextTier = data.contextTier === 'default' || data.contextTier === 'long_context'
    ? data.contextTier
    : windowTokens ? nearestTier(windows, windowTokens) : undefined
  return {
    changeId: change.id,
    at: Date.parse(change.timestamp),
    ...(typeof data.source === 'string' ? { source: data.source } : {}),
    ...(model ? { model } : {}),
    ...(typeof data.reasoningEffort === 'string' ? { reasoningEffort: data.reasoningEffort } : {}),
    contextTier,
    contextTokenLimit: (contextTier && windows[contextTier]) || windowTokens,
    ...(window ? { windowLabel: window[1] + window[2] } : {}),
  }
}

/** How the log settles a kept terminal change. */
export type PendingSwitchOutcome =
  /** Copilot logged the `/model` switch it asked for. */
  | { kind: 'switched'; logged: LoggedRuntime }
  /** The user switched the terminal to another model after asking: theirs wins. */
  | { kind: 'superseded' }
  /** Typed, and a read begun after the deadline found no switch. */
  | { kind: 'unconfirmed' }
  | { kind: 'waiting' }

/**
 * The sources of a model change the user chose in the terminal. Copilot's
 * own choices, such as a rate-limit fallback, plan mode or startup, are not
 * the user's and leave a kept change waiting.
 */
const USER_MODEL_CHANGE_SOURCES: ReadonlySet<string> = new Set([
  'model_command', 'model_picker', 'settings_command', 'config_command', 'changeboarding_shortcut',
])

/**
 * What the log read from `readStartedAt` says of `pending`. Only a change
 * the user chose, logged at or after it was asked for, settles it: a
 * `/model` to its model switched it; one to another model supersedes it.
 * Only a read that began after `typedAt + confirmMs` can call a typed
 * change unconfirmed, so a slow read or a busy host never turns a switch
 * into a failure. The log is read back only to the request.
 */
export function pendingSwitchOutcome(
  events: readonly SessionEvent[],
  pending: Pick<PendingRuntimeChange, 'model' | 'requestedAt' | 'restart' | 'typedAt'>,
  readStartedAt: number,
  now: number,
  confirmMs: number,
  limitsOf?: (model: string) => PromptLimits | undefined,
): PendingSwitchOutcome {
  const since = Date.parse(pending.requestedAt)
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]
    if (Date.parse(event.timestamp) < since) break
    if (!isSessionModelChange(event)) continue
    const data = record(event.data)
    if (typeof data.source !== 'string' || !USER_MODEL_CHANGE_SOURCES.has(data.source)) continue
    if (data.newModel !== pending.model) return { kind: 'superseded' }
    if (!pending.restart && data.source === 'model_command') {
      return { kind: 'switched', logged: runtimeOfChange(events, index, limitsOf) }
    }
    break
  }
  if (pending.typedAt !== undefined) {
    const deadline = pending.typedAt + confirmMs
    if (now > deadline && readStartedAt > deadline) return { kind: 'unconfirmed' }
  }
  return { kind: 'waiting' }
}

/** The largest window `model` offers, in tokens. */
export function largestContextWindow(model: RuntimeModelOption): number | undefined {
  const limits = model.contextTiers.map((tier) => model.contextTokenLimits?.[tier] ?? 0).filter((limit) => limit > 0)
  return limits.length ? Math.max(...limits) : undefined
}

/** Tokens as the notice states them: 170,291 is "170k". */
export function thousands(tokens: number): string {
  return `${Math.round(tokens / 1_000)}k`
}
