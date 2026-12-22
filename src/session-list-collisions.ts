import { closestCenter, pointerWithin } from '@dnd-kit/core'
import type { CollisionDetection, DroppableContainer, KeyboardCoordinateGetter } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'

const kind = (container: { id: string | number }) => String(container.id).split(':', 1)[0]

/**
 * Where a key carries a row in the Sessions list: to the next row, computer
 * or category header. A category's own place spans its rows and dnd-kit ranks
 * places by their corners, so it would stand in for the row above the last of
 * two, and that row could not pass it.
 */
export const sessionListKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { droppableContainers } = args.context
  // The map's own class, which keeps its lookups.
  const Stops = droppableContainers.constructor as new (
    entries: Iterable<[DroppableContainer['id'], DroppableContainer]>,
  ) => typeof droppableContainers
  const stops = new Stops([...droppableContainers].filter(([, container]) => kind(container) !== 'category'))
  return sortableKeyboardCoordinates(event, { ...args, context: { ...args.context, droppableContainers: stops } })
}

/**
 * Where a drag in the Sessions list lands.
 *
 * Rows trade places by the nearest centre, as they always have, and a
 * computer only ever trades places with computers. A category takes a session
 * only while the pointer is over it: onto the session under the pointer, the
 * nearest of its sessions below its header, or the header itself. So a row
 * carried close to a category, but not onto it, never ends up inside. A
 * keyboard move has no pointer: it carries the row's top edge onto its
 * target's, so it lands in a category whose header that edge reaches, empty
 * or not, and otherwise trades places by the nearest centre.
 */
export const sessionListCollisions: CollisionDetection = (args) => {
  if (kind(args.active) === 'computer') {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((container) => kind(container) === 'computer'),
    })
  }
  const sections = args.droppableContainers.filter((container) => kind(container) === 'category')
  // A category header is only a keyboard stop; it lands as its category.
  const headers = args.droppableContainers.filter((container) => kind(container) === 'category-header')
  const others = args.droppableContainers.filter((container) => !['category', 'category-header'].includes(kind(container)))
  const inside = (container: DroppableContainer, section: DroppableContainer) => {
    const rect = args.droppableRects.get(container.id)
    const outer = args.droppableRects.get(section.id)
    return Boolean(rect && outer && rect.top >= outer.top && rect.bottom <= outer.bottom)
  }
  const rowsIn = (section: DroppableContainer) =>
    others.filter((container) => kind(container) === 'session' && inside(container, section))
  if (!args.pointerCoordinates) {
    const edge = args.collisionRect.top + 1
    const reaches = (id: DroppableContainer['id']) => {
      const rect = args.droppableRects.get(id)
      return Boolean(rect && edge >= rect.top && edge <= rect.bottom)
    }
    const stop = headers.find((header) => reaches(header.id))
    const category = stop
      ? sections.find((section) => String(section.id) === `category:${String(stop.id).slice('category-header:'.length)}`)
      : sections.find((section) => {
        if (!reaches(section.id)) return false
        const rows = rowsIn(section)
        return rows.length === 0 || edge < Math.min(...rows.map((row) => args.droppableRects.get(row.id)!.top))
      })
    if (category) return [{ id: category.id, data: { droppableContainer: category, value: 0 } }]
    return closestCenter({ ...args, droppableContainers: others })
  }
  const [over] = pointerWithin({ ...args, droppableContainers: sections })
  const section = over && sections.find((container) => container.id === over.id)
  if (!section) {
    return closestCenter({
      ...args,
      droppableContainers: others.filter((container) => !sections.some((outer) => inside(container, outer))),
    })
  }
  const members = rowsIn(section)
  const [row] = pointerWithin({ ...args, droppableContainers: members })
  if (row) return [row, over]
  const firstRow = Math.min(...members.map((member) => args.droppableRects.get(member.id)!.top))
  if (members.length === 0 || args.pointerCoordinates.y < firstRow) return [over]
  return [...closestCenter({ ...args, droppableContainers: members }).slice(0, 1), over]
}
