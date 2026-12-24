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

/**
 * How every context-size menu names a tier: by its token limit, by which tier
 * it is when it reports none, and by both when the tiers report the same one.
 */
export function contextSizeLabel(model: Pick<RuntimeModelOption, 'contextTokenLimits'>, tier: ContextTier): string {
  const limits = model.contextTokenLimits
  const limit = limits?.[tier]
  const name = tier === 'long_context' ? 'Long' : 'Standard'
  if (!limit) return name
  const tokens = `${compactTokens(limit)} tokens`
  return limits?.default === limits?.long_context ? `${name} (${tokens})` : tokens
}
