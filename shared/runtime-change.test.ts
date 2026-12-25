import { describe, expect, it } from 'vitest'
import type { ConfigureRuntimeInput, RuntimeModelOption, SessionRuntimeInfo } from './contracts.js'
import { restartReason, terminalRuntimeChangeKind } from './runtime-change.js'

const target: RuntimeModelOption = {
  id: 'target',
  name: 'Target',
  reasoningEfforts: ['low', 'medium', 'high'],
  defaultReasoningEffort: 'medium',
  contextTiers: ['default', 'long_context'],
  contextTokenLimits: { default: 128_000, long_context: 1_000_000 },
}
const current: SessionRuntimeInfo = {
  model: 'current', reasoningEffort: 'high', contextTier: 'default', mode: 'interactive', contextTokens: 20_000,
}
const change = (input: Partial<ConfigureRuntimeInput>): ConfigureRuntimeInput => ({
  model: 'target', contextTier: 'default', ...input,
})

describe('terminalRuntimeChangeKind', () => {
  it.each([
    ['a new model at its default effort', current, target, change({ reasoningEffort: 'medium' }), 'in-place'],
    ['a new model with no effort chosen', current, target, change({}), 'in-place'],
    ['a new model without efforts', current, { ...target, reasoningEfforts: [], defaultReasoningEffort: undefined },
      change({ reasoningEffort: 'high' }), 'in-place'],
    ['a new model at another effort', current, target, change({ reasoningEffort: 'high' }), 'restart'],
    ['another effort on the same model', current, { ...target, id: 'current' },
      change({ model: 'current', reasoningEffort: 'medium' }), 'restart'],
    ['another mode', current, target, change({ mode: 'plan' }), 'restart'],
    ['another size', current, target, change({ contextTier: 'long_context' }), 'restart'],
    ['the same settings', current, { ...target, id: 'current' },
      change({ model: 'current', reasoningEffort: 'high', mode: 'interactive' }), 'none'],
    ['long context kept by a model that has it', { ...current, contextTier: 'long_context' }, target,
      change({ contextTier: 'long_context' }), 'in-place'],
    ['long context the new model lacks, kept', { ...current, contextTier: 'long_context' },
      { ...target, contextTiers: ['default' as const] }, change({ contextTier: 'long_context' }), 'restart'],
    ['long context the new model lacks, dropped', { ...current, contextTier: 'long_context' },
      { ...target, contextTiers: ['default' as const] }, change({}), 'in-place'],
    ['no recorded mode, interactive', { ...current, mode: undefined }, target, change({ mode: 'interactive' }), 'in-place'],
  ] as const)('classifies %s', (_name, from, to, input, kind) => {
    // `as const` makes the cases' arrays readonly.
    expect(terminalRuntimeChangeKind(from, to as RuntimeModelOption, input)).toBe(kind)
  })

  // Copilot asks before switching to a window the conversation outgrew, and
  // the app never answers that dialog, so a switch not known to fit restarts (#1072).
  it.each([
    ['an unknown current runtime', undefined, target],
    ['an unknown conversation size', { ...current, contextTokens: undefined }, target],
    ['a conversation over every window', { ...current, contextTokens: 1_200_000 }, target],
    ['a model whose windows are unknown', current, { ...target, contextTokenLimits: undefined }],
  ])('restarts a model change over %s', (_name, from, to) => {
    expect(terminalRuntimeChangeKind(from, to, change({}))).toBe('restart')
    expect(restartReason(from, to, change({}))).toBe('')
  })

  it('switches in place when the conversation fits a window the new model offers', () => {
    expect(terminalRuntimeChangeKind({ ...current, contextTokens: 200_000 }, target, change({}))).toBe('in-place')
  })

  it('switches in place over an empty conversation, whose size is known', () => {
    expect(terminalRuntimeChangeKind({ ...current, contextTokens: 0 }, target, change({}))).toBe('in-place')
  })
})

describe('restartReason', () => {
  it.each([
    ['High effort', current, target, change({ reasoningEffort: 'high' })],
    ['Plan mode', current, target, change({ mode: 'plan' })],
    ['Long context', current, target, change({ contextTier: 'long_context' })],
    ['Default context', { ...current, contextTier: 'long_context' }, { ...target, id: 'current' },
      change({ model: 'current', reasoningEffort: 'high' })],
  ] as const)('names %s', (reason, from, to, input) => {
    expect(restartReason(from, to, input)).toBe(reason)
  })
})
