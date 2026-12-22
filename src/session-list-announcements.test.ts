import type { Active, Over } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'
import { sessionListAnnouncements } from './session-list-announcements'

const names: Record<string, string> = {
  'session:studio:plan': 'Plan the workspace',
  'session:studio:review': 'Review the release',
  'computer:studio': 'Studio',
  'category:lab': 'the Homelab category',
  'category-header:lab': 'the Homelab category',
}
const announce = sessionListAnnouncements((id) => names[id])
const active = (id: string) => ({ id }) as unknown as Active
const over = (id: string) => ({ id }) as unknown as Over

describe('session list announcements', () => {
  it('names what is carried and where it is, never an id', () => {
    expect(announce.onDragStart({ active: active('session:studio:plan') })).toBe('Picked up Plan the workspace.')
    expect(announce.onDragOver({ active: active('session:studio:plan'), over: over('category:lab') }))
      .toBe('Plan the workspace is over the Homelab category.')
    expect(announce.onDragOver({ active: active('session:studio:plan'), over: over('session:studio:review') }))
      .toBe('Plan the workspace is over Review the release.')
    expect(announce.onDragEnd({ active: active('computer:studio'), over: over('computer:studio') }))
      .toBe('Studio was dropped in its own place.')
    expect(announce.onDragCancel({ active: active('session:studio:plan'), over: null }))
      .toBe('Moving Plan the workspace was cancelled.')
  })

  it('says when the carried row is back in its own place or over nothing', () => {
    expect(announce.onDragOver({ active: active('session:studio:plan'), over: over('session:studio:plan') }))
      .toBe('Plan the workspace is back in its own place.')
    expect(announce.onDragOver({ active: active('session:studio:plan'), over: null }))
      .toBe('Plan the workspace is not over a place it can go.')
    expect(announce.onDragEnd({ active: active('session:studio:plan'), over: null }))
      .toBe('Plan the workspace was dropped where it was.')
  })

  it('falls back to a plain description for something it cannot name', () => {
    expect(announce.onDragStart({ active: active('session:gone:old') })).toBe('Picked up the session.')
    expect(announce.onDragOver({ active: active('computer:gone'), over: over('category:gone') }))
      .toBe('The computer is over the category.')
  })
})
