import { describe, expect, it } from 'vitest'
import { defaultRailOrder, moveRailEntry, normalizeRailOrder, RAIL_ORDER_MAX_ENTRIES, withUnknownRailEntries } from './rail-order.js'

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

describe('withUnknownRailEntries', () => {
  it('keeps entries only a newer release knows, each after the entry it followed', () => {
    const saved = ['timeline', 'knowledge', 'sessions', 'agenda', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler']
    const moved = moveRailEntry(normalizeRailOrder(saved), 'sessions', -1)
    expect(withUnknownRailEntries(saved, moved)).toEqual([
      'timeline', 'sessions', 'agenda', 'knowledge', 'oracle', 'recentlyClosed', 'host', 'notifications', 'scheduler',
    ])
  })

  it('returns the order as it is when nothing unknown was saved', () => {
    expect(withUnknownRailEntries(undefined, [...defaultRailOrder])).toEqual(defaultRailOrder)
    expect(withUnknownRailEntries(['sessions', 'sessions'], [...defaultRailOrder])).toEqual(defaultRailOrder)
  })

  it('stays within the stored bounds, keeping every known entry', () => {
    const unknown = Array.from({ length: RAIL_ORDER_MAX_ENTRIES }, (_, index) => `future-${index}`)
    const merged = withUnknownRailEntries(['sessions', ...unknown], [...defaultRailOrder])
    expect(merged).toHaveLength(RAIL_ORDER_MAX_ENTRIES)
    expect(merged).toEqual(expect.arrayContaining([...defaultRailOrder]))
    expect(merged.slice(0, 2)).toEqual(['sessions', 'future-0'])
  })
})
