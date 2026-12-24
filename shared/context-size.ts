import type { RuntimeModelOption } from './contracts.js'

type ContextTier = RuntimeModelOption['contextTiers'][number]

export function compactTokens(value: number): string {
  if (value < 1_000) {
    return String(value)
  }
  if (value < 1_000_000) {
    return `${(value / 1_000).toFixed(value < 10_000 ? 1 : 0)}k`
  }
  return `${(value / 1_000_000).toFixed(1)}m`
}

/** How every context-size menu names a tier: by its token limit, or else by which tier it is. */
export function contextSizeLabel(model: Pick<RuntimeModelOption, 'contextTokenLimits'>, tier: ContextTier): string {
  const limit = model.contextTokenLimits?.[tier]
  return limit ? `${compactTokens(limit)} tokens` : tier === 'long_context' ? 'Long' : 'Standard'
}
