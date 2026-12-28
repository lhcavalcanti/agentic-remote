import type { ClientRect, Collision, CollisionDetection, DroppableContainer } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'
import { sessionListCollisions } from './session-list-collisions'

type Args = Parameters<CollisionDetection>[0]

function rect(top: number, height: number, left = 0, width = 300): ClientRect {
  return { top, height, left, width, bottom: top + height, right: left + width }
}

/**
 * Two categories above one computer:
 *   category:reviews 0-100, header 0-30, with session:hub:a 30-60 and session:hub:b 60-90
 *   category:plans   110-140, closed, header only
 *   computer:hub     150-260, with session:hub:c 180-210 and session:hub:d 220-250
 */
const layout: Record<string, ClientRect> = {
  'category:reviews': rect(0, 100),
  'category-header:reviews': rect(0, 30),
  'category-header:plans': rect(110, 30),
  'session:hub:a': rect(30, 30),
  'session:hub:b': rect(60, 30),
  'category:plans': rect(110, 30),
  'computer:hub': rect(150, 110),
  'session:hub:c': rect(180, 30),
  'session:hub:d': rect(220, 30),
}

function args(active: string, pointer: { x: number; y: number } | null, dragged: ClientRect): Args {
  const droppableContainers = Object.keys(layout).map((id) => ({ id }) as unknown as DroppableContainer)
  return {
    active: { id: active } as Args['active'],
    collisionRect: dragged,
    droppableRects: new Map(Object.entries(layout)),
    droppableContainers,
    pointerCoordinates: pointer,
  }
}

const ids = (collisions: Collision[]) => collisions.map((collision) => collision.id)

describe('session list collisions', () => {
  it('lands on the session under the pointer inside a category', () => {
    expect(ids(sessionListCollisions(args('session:hub:c', { x: 100, y: 70 }, rect(55, 30))))[0])
      .toBe('session:hub:b')
  })

  it('lands on the category itself over its header', () => {
    expect(ids(sessionListCollisions(args('session:hub:c', { x: 100, y: 10 }, rect(0, 30)))))
      .toEqual(['category:reviews'])
    expect(ids(sessionListCollisions(args('session:hub:c', { x: 100, y: 120 }, rect(105, 30)))))
      .toEqual(['category:plans'])
  })

  it('takes the nearest of a category\'s sessions below its header when between them', () => {
    expect(ids(sessionListCollisions(args('session:hub:c', { x: 100, y: 95 }, rect(80, 30))))[0])
      .toBe('session:hub:b')
  })

  it('never lands in a category the pointer is not over, however close the dragged row comes', () => {
    // Pointer on the rule between the categories and the computer: the row's
    // centre is nearest the closed category, which must not take it.
    const collisions = ids(sessionListCollisions(args('session:hub:d', { x: 100, y: 145 }, rect(125, 30))))
    expect(collisions[0]).not.toMatch(/^category:/)
    expect(['session:hub:c', 'computer:hub', 'session:hub:d']).toContain(collisions[0])
  })

  // A keyboard move has no pointer: it carries the row's top edge onto its target's.
  it('lands a keyboard move on the category whose header it reaches, open, closed or empty', () => {
    expect(ids(sessionListCollisions(args('session:hub:c', null, rect(0, 30)))))
      .toEqual(['category:reviews'])
    expect(ids(sessionListCollisions(args('session:hub:c', null, rect(110, 30)))))
      .toEqual(['category:plans'])
  })

  it('trades places by the nearest centre in a keyboard move onto a session, in a category or not', () => {
    expect(ids(sessionListCollisions(args('session:hub:c', null, rect(60, 30))))[0]).toBe('session:hub:b')
    expect(ids(sessionListCollisions(args('session:hub:a', null, rect(220, 30))))[0]).toBe('session:hub:d')
    // Between a category and the computer below it, the row stays out of the category.
    expect(ids(sessionListCollisions(args('session:hub:d', null, rect(142, 30))))).not.toContain('category:plans')
  })

  it('lands a keyboard stop on a header as its category, and never offers the header itself', () => {
    expect(ids(sessionListCollisions(args('session:hub:d', null, rect(0, 30))))).toEqual(['category:reviews'])
    expect(ids(sessionListCollisions(args('session:hub:d', null, rect(110, 30))))).toEqual(['category:plans'])
    for (const top of [45, 95, 150, 230]) {
      expect(ids(sessionListCollisions(args('session:hub:d', null, rect(top, 30)))).join())
        .not.toMatch(/category-header:/)
    }
    expect(ids(sessionListCollisions(args('session:hub:c', { x: 100, y: 10 }, rect(0, 30))))).toEqual(['category:reviews'])
  })

  it('lets computers trade places only with computers', () => {
    expect(ids(sessionListCollisions(args('computer:hub', { x: 100, y: 10 }, rect(0, 30)))))
      .toEqual(['computer:hub'])
  })
})
