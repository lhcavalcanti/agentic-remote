import type { SessionEvent } from '@github/copilot-sdk'
import type { RuntimeModelOption } from '../shared/contracts.js'

type ContextTier = RuntimeModelOption['contextTiers'][number]

/** What Copilot logged for a `/model` switch: the change, and the line naming its window. */
export interface LoggedModelSwitch {
  reasoningEffort?: string
  /** The window Copilot chose, in tokens, read from its info line. */
  windowTokens?: number
  /** That window as Copilot wrote it, such as "936K". */
  windowLabel?: string
  /** False until the info line that follows the change is logged. */
  described: boolean
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

/**
 * The latest `/model` switch to `model` logged at or after `since`. Copilot
 * logs `session.model_change` and, right after it, a `session.info` line
 * such as "Model changed from … to … (medium) (936K context) for this session".
 */
export function loggedModelSwitch(
  events: readonly SessionEvent[],
  model: string,
  since: string,
): LoggedModelSwitch | undefined {
  const sinceAt = Date.parse(since)
  const index = events.findLastIndex((event) => {
    const data = record(event.data)
    return event.type === 'session.model_change' && data.source === 'model_command' &&
      data.newModel === model && Date.parse(event.timestamp) >= sinceAt
  })
  if (index < 0) return undefined
  const change = events[index]
  const info = events.slice(index + 1).find((event) =>
    event.type === 'session.info' && event.parentId === change.id && record(event.data).infoType === 'model')
  const window = /\((\d+(?:\.\d+)?)([KM]) context\)/.exec(String(record(info?.data).message ?? ''))
  const effort = record(change.data).reasoningEffort
  return {
    ...(typeof effort === 'string' ? { reasoningEffort: effort } : {}),
    ...(window
      ? { windowTokens: Number(window[1]) * (window[2] === 'M' ? 1_000_000 : 1_000), windowLabel: window[1] + window[2] }
      : {}),
    described: Boolean(info),
  }
}

/** The tier of `model` whose window is nearest `tokens`. */
export function nearestContextTier(model: RuntimeModelOption, tokens: number): ContextTier | undefined {
  let nearest: ContextTier | undefined
  for (const tier of model.contextTiers) {
    const limit = model.contextTokenLimits?.[tier]
    if (!limit) continue
    const current = nearest && model.contextTokenLimits?.[nearest]
    if (!current || Math.abs(limit - tokens) < Math.abs(current - tokens)) nearest = tier
  }
  return nearest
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

/**
 * Copilot's dialog asking to compact before switching to a model whose
 * prompt limit the conversation exceeds. Escape keeps the current model.
 */
export function isCompactBeforeSwitchDialog(pane: string): boolean {
  return /Compact conversation before switching\?/.test(pane)
}

/**
 * The reason the compact dialog gives, from its "Your conversation is using
 * ~170,291 tokens, which exceeds …'s prompt limit of 136,000 tokens.", which
 * the dialog's frame may wrap over several rows.
 */
export function compactDialogReason(pane: string): string {
  const text = pane.split('\n')
    .map((row) => row.replace(/^\s*[│┃]/u, '').replace(/[│┃]\s*$/u, '').trim())
    .join(' ')
  const limits = /~([\d,]+) tokens\b.*?prompt limit of ([\d,]+) tokens/.exec(text)
  if (!limits) return 'the conversation is over its limit'
  const [used, limit] = [limits[1], limits[2]].map((value) => Number(value.replaceAll(',', '')))
  return `the conversation (~${thousands(used)} tokens) is over its ${thousands(limit)} limit`
}
