/**
 * The reorderable entries of the desktop UI v2 rail, in their default order.
 * Manage computers and App settings stay pinned below them and are not listed.
 */
export const defaultRailOrder = [
  'sessions',
  'oracle',
  'knowledge',
  'recentlyClosed',
  'host',
  'notifications',
  'scheduler',
] as const

export type RailEntryId = (typeof defaultRailOrder)[number]

/** Bounds for the stored list, which may name entries only a newer release knows. */
export const RAIL_ORDER_MAX_ENTRIES = 32
export const RAIL_ORDER_MAX_ID_LENGTH = 64

const known = new Set<string>(defaultRailOrder)

export function isRailEntryId(value: string): value is RailEntryId {
  return known.has(value)
}

/**
 * Reads a saved order: unknown entries and repeats are dropped, and an entry
 * the list does not name goes right after the entry it follows by default
 * (first when nothing precedes it), so new entries land where they would by default.
 */
export function normalizeRailOrder(saved: readonly string[] | undefined): RailEntryId[] {
  const order: RailEntryId[] = []
  for (const id of saved ?? []) {
    if (isRailEntryId(id) && !order.includes(id)) order.push(id)
  }
  defaultRailOrder.forEach((id, index) => {
    if (order.includes(id)) return
    const predecessor = defaultRailOrder[index - 1]
    order.splice(predecessor === undefined ? 0 : order.indexOf(predecessor) + 1, 0, id)
  })
  return order
}

/**
 * The list to save after a change to the known entries: an entry only a newer
 * release knows stays right after the known entry it followed (first when
 * nothing did), so this release does not erase it. The surplus past the stored
 * bound is dropped from the end, keeping every known entry.
 */
export function withUnknownRailEntries(saved: readonly string[] | undefined, order: readonly RailEntryId[]): string[] {
  const after = new Map<string | undefined, string[]>()
  let anchor: string | undefined
  for (const id of new Set(saved)) {
    if (isRailEntryId(id)) anchor = id
    else after.set(anchor, [...(after.get(anchor) ?? []), id])
  }
  let room = RAIL_ORDER_MAX_ENTRIES - order.length
  const merged: string[] = []
  for (const id of [undefined, ...order]) {
    if (id !== undefined) merged.push(id)
    for (const unknown of after.get(id) ?? []) {
      if (room <= 0) break
      merged.push(unknown)
      room -= 1
    }
  }
  return merged
}

/** Swaps an entry with its neighbour; at either end the order is returned unchanged. */
export function moveRailEntry(order: readonly RailEntryId[], id: RailEntryId, step: -1 | 1): RailEntryId[] {
  const next = [...order]
  const from = next.indexOf(id)
  const to = from + step
  if (from < 0 || to < 0 || to >= next.length) return next
  ;[next[from], next[to]] = [next[to]!, next[from]!]
  return next
}
