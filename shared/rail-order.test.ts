import { describe, expect, it } from 'vitest'
import { defaultRailOrder, moveRailEntry, normalizeRailOrder } from './rail-order.js'

describe('normalizeRailOrder', () => {
  it('puts Oracle right after Sessions and before Knowledge by default', () => {
    expect(normalizeRailOrder(undefined)).toEqual([
      'sessions', 'oracle', 'knowledge', 'recentlyClosed', 'host', 'notifications', 'scheduler',
    ])
    expect(normalizeRailOrder([])).toEqual(defaultRailOrder)
  })

  it('keeps a complete saved order as it is', () => {
    const saved = ['scheduler', 'knowledge', 'sessions', 'notifications', 'oracle', 'host', 'recentlyClosed']
    expect(normalizeRailOrder(saved)).toEqual(saved)
  })

  it('ignores unknown entries and drops repeats', () => {
    expect(normalizeRailOrder([
      'knowledge', 'timeline', 'sessions', 'knowledge', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler',
    ])).toEqual(['knowledge', 'sessions', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler'])
  })

  it('places a missing entry right after the entry it follows by default', () => {
    // Oracle follows Sessions by default, wherever Sessions was moved.
    expect(normalizeRailOrder(['knowledge', 'sessions', 'recentlyClosed', 'host', 'notifications', 'scheduler']))
      .toEqual(['knowledge', 'sessions', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler'])
    // Sessions has nothing before it by default, so it goes first.
    expect(normalizeRailOrder(['scheduler', 'oracle']))
      .toEqual(['sessions', 'scheduler', 'oracle', 'knowledge', 'recentlyClosed', 'host', 'notifications'])
  })
})

describe('moveRailEntry', () => {
  it('swaps an entry with its neighbour', () => {
    expect(moveRailEntry(defaultRailOrder, 'knowledge', -1).slice(0, 3)).toEqual(['sessions', 'knowledge', 'oracle'])
    expect(moveRailEntry(defaultRailOrder, 'sessions', 1).slice(0, 3)).toEqual(['oracle', 'sessions', 'knowledge'])
  })

  it('leaves the order alone at either end', () => {
    expect(moveRailEntry(defaultRailOrder, 'sessions', -1)).toEqual(defaultRailOrder)
    expect(moveRailEntry(defaultRailOrder, 'scheduler', 1)).toEqual(defaultRailOrder)
  })
})
