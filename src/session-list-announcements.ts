import type { Announcements, UniqueIdentifier } from '@dnd-kit/core'

const fallbacks: Record<string, string> = {
  session: 'the session',
  computer: 'the computer',
  category: 'the category',
  'category-header': 'the category',
}

/**
 * What a screen reader hears while a session or computer is carried through
 * the Sessions list: names, never ids. `nameOf` names a draggable or droppable
 * id; a category should read as "the Name category".
 */
export function sessionListAnnouncements(nameOf: (id: string) => string | undefined): Announcements {
  const name = (id: UniqueIdentifier) =>
    nameOf(String(id)) ?? fallbacks[String(id).split(':', 1)[0]] ?? 'the item'
  // Only a fallback is capitalized; a session's own title is said as written.
  const subject = (id: UniqueIdentifier) => {
    const named = nameOf(String(id))
    if (named) return named
    const plain = name(id)
    return plain.charAt(0).toUpperCase() + plain.slice(1)
  }
  // dnd-kit says where a row is as soon as it is picked up: its own place.
  // Saying so would replace "Picked up …" and sound like a cancel.
  let justPickedUp: UniqueIdentifier | undefined
  return {
    onDragStart: ({ active }) => {
      justPickedUp = active.id
      return `Picked up ${name(active.id)}.`
    },
    onDragOver: ({ active, over }) => {
      const first = justPickedUp === active.id
      justPickedUp = undefined
      if (!over) return `${subject(active.id)} is not over a place it can go.`
      if (over.id === active.id) return first ? undefined : `${subject(active.id)} is back in its own place.`
      return `${subject(active.id)} is over ${name(over.id)}.`
    },
    onDragEnd: ({ active, over }) => !over
      ? `${subject(active.id)} was dropped where it was.`
      : over.id === active.id
        ? `${subject(active.id)} was dropped in its own place.`
        : `${subject(active.id)} was dropped on ${name(over.id)}.`,
    onDragCancel: ({ active }) => `Moving ${name(active.id)} was cancelled.`,
  }
}
