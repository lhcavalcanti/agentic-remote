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
  const window = CONTEXT_WINDOW.exec(String(record(info?.data).message ?? ''))
  const effort = record(change.data).reasoningEffort
  return {
    ...(typeof effort === 'string' ? { reasoningEffort: effort } : {}),
    ...(window ? { windowTokens: windowTokens(window), windowLabel: window[1] + window[2] } : {}),
    described: Boolean(info),
  }
}

const CONTEXT_WINDOW = /\((\d+(?:\.\d+)?)([KM]) context\)/

function windowTokens(match: RegExpExecArray): number {
  return Number(match[1]) * (match[2] === 'M' ? 1_000_000 : 1_000)
}

/** The window, in tokens, a `/model` info line names, such as 936,000 for "(936K context)". */
export function contextWindowTokens(message: string | undefined): number | undefined {
  const window = message ? CONTEXT_WINDOW.exec(message) : null
  return window ? windowTokens(window) : undefined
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

const COMPACT_DIALOG_TITLE = /Compact conversation before switching\?/
// Below its last option the dialog has only its hint, frame, and footer.
const ROWS_BELOW_DIALOG = 4

function unframed(row: string): string {
  return row.replace(/^\s*[│┃]/u, '').replace(/[│┃]\s*$/u, '').trim()
}

/**
 * The rows of the compact dialog Copilot is showing, from its title down,
 * or nothing when the pane shows none. An answered dialog stays in the
 * scrollback above the prompt, and its title can be quoted or typed, so only
 * the last title followed by both options, near the bottom, is live.
 */
function liveCompactDialog(pane: string): string[] | undefined {
  const rows = pane.split('\n').map(unframed)
  const title = rows.findLastIndex((row) => COMPACT_DIALOG_TITLE.test(row))
  if (title < 0) return undefined
  const compact = rows.findIndex((row, index) => index > title && /^(?:❯\s*)?1\. Compact and switch\b/u.test(row))
  const keep = compact < 0 ? -1 : rows.findIndex((row, index) => index > compact && /^2\. Keep current model\b/.test(row))
  if (keep < 0) return undefined
  const below = rows.slice(keep + 1).filter((row) => row && !/^[╰╯─━\s]*$/u.test(row))
  // The dialog takes the prompt's place, so a prompt below it was answered.
  if (below.length > ROWS_BELOW_DIALOG || below.some((row) => row.startsWith('❯'))) return undefined
  return rows.slice(title)
}

/**
 * Copilot's dialog asking to compact before switching to a model whose
 * prompt limit the conversation exceeds. Escape keeps the current model.
 */
export function isCompactBeforeSwitchDialog(pane: string): boolean {
  return liveCompactDialog(pane) !== undefined
}

/**
 * The reason the compact dialog gives, from its "Your conversation is using
 * ~170,291 tokens, which exceeds …'s prompt limit of 136,000 tokens.", which
 * the dialog's frame may wrap over several rows.
 */
export function compactDialogReason(pane: string): string {
  const rows = liveCompactDialog(pane) ?? pane.split('\n').map(unframed)
  const limits = /~([\d,]+) tokens\b.*?prompt limit of ([\d,]+) tokens/.exec(rows.join(' '))
  if (!limits) return 'the conversation is over its limit'
  const [used, limit] = [limits[1], limits[2]].map((value) => Number(value.replaceAll(',', '')))
  return `the conversation (~${thousands(used)} tokens) is over its ${thousands(limit)} limit`
}

/** The model the compact dialog showing would switch to, from its "…exceeds <model>'s prompt limit…". */
export function compactDialogModel(pane: string): string | undefined {
  const rows = liveCompactDialog(pane)
  return rows ? /\bexceeds\s+(\S+?)'s prompt limit\b/.exec(rows.join(' '))?.[1] : undefined
}
