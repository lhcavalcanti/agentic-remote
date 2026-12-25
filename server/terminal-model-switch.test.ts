import type { SessionEvent } from '@github/copilot-sdk'
import { describe, expect, it } from 'vitest'
import { pendingSwitchOutcome, runtimeFromLog } from './terminal-model-switch.js'

const at = (seconds: number) => new Date(Date.UTC(2026, 6, 22, 0, 0, seconds)).toISOString()
const change = (id: string, model: string, seconds: number, extra: Record<string, unknown> = {}) => ({
  type: 'session.model_change', id, parentId: null, timestamp: at(seconds),
  data: { source: 'model_command', newModel: model, previousModel: 'fixture-default', reasoningEffort: 'medium', ...extra },
}) as unknown as SessionEvent
const info = (id: string, window: string, seconds: number) => ({
  type: 'session.info', id: `${id}-info`, parentId: id, timestamp: at(seconds),
  data: { infoType: 'model', message: `Model changed from A (medium) to B (medium) (${window} context) for this session` },
}) as unknown as SessionEvent
const limits = { default: 50_000, long: 100_000 }

describe('runtimeFromLog', () => {
  it('reads the latest switch and the window its info line names', () => {
    expect(runtimeFromLog([
      change('first', 'fixture-other', 1), info('first', '50K', 1),
      change('second', 'fixture-configurable', 5), info('second', '100K', 5),
    ], () => limits)).toEqual({
      changeId: 'second', at: Date.parse(at(5)), source: 'model_command', model: 'fixture-configurable',
      reasoningEffort: 'medium', contextTier: 'long_context', contextTokenLimit: 100_000, windowLabel: '100K',
    })
  })

  it('takes the tier Copilot logged over the window', () => {
    expect(runtimeFromLog([change('c', 'm', 1, { contextTier: 'default' }), info('c', '100K', 1)], () => limits))
      .toMatchObject({ contextTier: 'default', contextTokenLimit: 50_000 })
  })

  it('gives the named window as the limit when the catalog has no limits', () => {
    expect(runtimeFromLog([change('c', 'm', 1), info('c', '1.5M', 1)]))
      .toMatchObject({ contextTier: undefined, contextTokenLimit: 1_500_000, windowLabel: '1.5M' })
  })

  it('ignores an info line for another change and a background agent\'s switch', () => {
    const agent = { ...change('agent', 'fixture-agent', 9), agentId: 'background' } as SessionEvent
    expect(runtimeFromLog([change('c', 'm', 1), info('other', '100K', 1), agent], () => limits))
      .toMatchObject({ changeId: 'c', model: 'm', contextTier: undefined, contextTokenLimit: undefined })
  })

  it('says nothing for a log without a switch', () => {
    expect(runtimeFromLog([])).toBeUndefined()
  })
})

describe('pendingSwitchOutcome', () => {
  const pending = { model: 'fixture-configurable', requestedAt: at(10) }
  const confirmMs = 10_000
  const outcome = (events: SessionEvent[], typedAt?: number, readStartedAt = Date.parse(at(11)), now = readStartedAt) =>
    pendingSwitchOutcome(events, { ...pending, ...(typedAt === undefined ? {} : { typedAt }) }, readStartedAt, now, confirmMs)

  it('is switched by a /model change to the target at or after the request', () => {
    expect(outcome([change('c', 'fixture-configurable', 10), info('c', '100K', 10)]))
      .toMatchObject({ kind: 'switched', logged: { model: 'fixture-configurable', windowLabel: '100K' } })
  })

  it('is superseded by the user switching to another model after the request', () => {
    expect(outcome([change('c', 'fixture-other', 12)])).toEqual({ kind: 'superseded' })
  })

  it.each(['model_picker', 'settings_command', 'config_command'])(
    'is superseded by the user choosing another model with %s',
    (source) => {
      expect(outcome([change('c', 'fixture-other', 12, { source })])).toEqual({ kind: 'superseded' })
    },
  )

  it.each(['automatic', 'startup', 'plan_mode', 'agent', 'managed_settings', 'repo_settings', undefined])(
    'keeps waiting through a change to another model the user did not choose (%s)',
    (source) => {
      expect(outcome([change('c', 'fixture-other', 12, { source })])).toEqual({ kind: 'waiting' })
    },
  )

  it('is superseded by a user choice even when an automatic change follows it', () => {
    expect(outcome([change('c', 'fixture-other', 12), change('d', 'fixture-fallback', 13, { source: 'automatic' })]))
      .toEqual({ kind: 'superseded' })
  })

  it('is switched by its /model even when an automatic change follows it', () => {
    expect(outcome([
      change('c', 'fixture-configurable', 12), info('c', '100K', 12),
      change('d', 'fixture-fallback', 13, { source: 'automatic' }),
    ])).toMatchObject({ kind: 'switched', logged: { model: 'fixture-configurable', windowLabel: '100K' } })
  })

  it('ignores a change logged before the request, of either model', () => {
    expect(outcome([change('old', 'fixture-other', 5), change('older', 'fixture-configurable', 4)]))
      .toEqual({ kind: 'waiting' })
  })

  it('is not matched by a change the app did not make with /model', () => {
    expect(outcome([change('c', 'fixture-configurable', 12, { source: 'resume' })])).toEqual({ kind: 'waiting' })
  })

  it('fails only once a read that began after the deadline finds nothing', () => {
    const typedAt = Date.parse(at(20))
    const deadline = typedAt + confirmMs
    // A busy host: the read began before the deadline and ended after it.
    expect(outcome([], typedAt, deadline - 1, deadline + 5_000)).toEqual({ kind: 'waiting' })
    expect(outcome([], typedAt, deadline, deadline + 1)).toEqual({ kind: 'waiting' })
    expect(outcome([], typedAt, deadline + 1, deadline + 1)).toEqual({ kind: 'unconfirmed' })
    expect(outcome([change('c', 'fixture-configurable', 25)], typedAt, deadline + 1, deadline + 1))
      .toMatchObject({ kind: 'switched' })
  })

  // A relaunch is what makes a restart; a /model to its model leaves the rest undone.
  it('is not switched by /model when the change needs a restart', () => {
    expect(pendingSwitchOutcome([change('c', 'fixture-configurable', 12)], { ...pending, restart: true }, 0, 0, confirmMs))
      .toEqual({ kind: 'waiting' })
  })

  it('never fails a change that was not typed', () => {
    expect(outcome([], undefined, Date.parse(at(100)))).toEqual({ kind: 'waiting' })
  })
})
