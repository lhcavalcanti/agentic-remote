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
 * it is when it reports none, and by both, the limit first, when the two tiers
 * it offers report the same one. Only an offered tier's limit counts: a model
 * reports its maximum as the limit of a tier it lacks.
 */
export function contextSizeLabel(
  model: Pick<RuntimeModelOption, 'contextTiers' | 'contextTokenLimits'>,
  tier: ContextTier,
): string {
  const limit = (offered: ContextTier) => model.contextTiers.includes(offered) ? model.contextTokenLimits?.[offered] : undefined
  const own = limit(tier)
  if (!own) return tier === 'long_context' ? 'Long' : 'Standard'
  const tokens = `${compactTokens(own)} tokens`
  const other = limit(tier === 'long_context' ? 'default' : 'long_context')
  return other === own ? `${tokens}, ${tier === 'long_context' ? 'long' : 'standard'}` : tokens
}
