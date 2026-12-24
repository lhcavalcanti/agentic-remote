import { describe, expect, it } from 'vitest'
import { contextSizeLabel } from './context-size.js'

describe('contextSizeLabel', () => {
  it('names a single size by its limit, not by the maximum reported as the size it lacks', () => {
    const model = { contextTiers: ['default' as const], contextTokenLimits: { default: 272_000, long_context: 272_000 } }
    expect(contextSizeLabel(model, 'default')).toBe('272k tokens')
  })

  it('names two sizes by their limits', () => {
    const model = { contextTiers: ['default' as const, 'long_context' as const], contextTokenLimits: { default: 128_000, long_context: 1_000_000 } }
    expect([contextSizeLabel(model, 'default'), contextSizeLabel(model, 'long_context')]).toEqual(['128k tokens', '1.0m tokens'])
  })

  it('names two sizes with the same limit apart, the limit first', () => {
    const model = { contextTiers: ['default' as const, 'long_context' as const], contextTokenLimits: { default: 272_000, long_context: 272_000 } }
    expect([contextSizeLabel(model, 'default'), contextSizeLabel(model, 'long_context')])
      .toEqual(['272k tokens, standard', '272k tokens, long'])
  })

  it('names two sizes whose limits read the same apart', () => {
    const model = { contextTiers: ['default' as const, 'long_context' as const], contextTokenLimits: { default: 200_000, long_context: 200_400 } }
    expect([contextSizeLabel(model, 'default'), contextSizeLabel(model, 'long_context')])
      .toEqual(['200k tokens, standard', '200k tokens, long'])
  })

  it('names sizes that report no limit by which size they are', () => {
    const model = { contextTiers: ['default' as const, 'long_context' as const] }
    expect([contextSizeLabel(model, 'default'), contextSizeLabel(model, 'long_context')]).toEqual(['Standard', 'Long'])
  })

  it('names a size the model does not offer by which size it is, not by a limit it reports for it', () => {
    const model = { contextTiers: ['default' as const], contextTokenLimits: { default: 1_000_000, long_context: 272_000 } }
    expect(contextSizeLabel(model, 'long_context')).toBe('Long')
  })
})
