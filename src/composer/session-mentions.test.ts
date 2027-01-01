import { describe, expect, it } from 'vitest'
import type { ManagedSession } from '../../shared/contracts'
import { attachesReference, matchingSessions, mentionAt, mentionName, namesSession } from './session-mentions'

/** The mention at the `|` in the text. */
const at = (marked: string) => mentionAt(marked.replace('|', ''), marked.indexOf('|'))

describe('mentionAt', () => {
  it.each([
    ['@|', { start: 0, query: '' }],
    ['@cou|', { start: 0, query: 'cou' }],
    ['ask @course plat|', { start: 4, query: 'course plat' }],
    ['ask\n@cou|', { start: 4, query: 'cou' }],
    ['ask\t@cou| about it', { start: 4, query: 'cou' }],
    // The nearest one before the caret is the one being typed.
    ['@Course Platform and @rec|', { start: 21, query: 'rec' }],
    // One inside a word is part of what is typed, not a new mention.
    ['@me@work|', { start: 0, query: 'me@work' }],
  ])('reads %j', (marked, mention) => {
    expect(at(marked)).toEqual(mention)
  })

  it.each([
    '|',
    'ask|',
    'mail ana@example.com|',
    'foo@bar|',
    '(@bar|',
    // Its own text comes after the caret, or on an earlier line.
    '|@cou',
    '@Injectable()\nclass Foo|',
    '@cou\r|',
    // A lone at sign, as in "9 @ 5", names nothing.
    'lunch @ |',
    'lunch @ noon|',
  ])('finds none in %j', (marked) => {
    expect(at(marked)).toBeUndefined()
  })
})

const listed = (id: string, minute: number, extra: Partial<ManagedSession> = {}): ManagedSession => ({
  id, computerId: 'hub', computerName: 'Hub', cwd: '/project', title: id,
  updatedAt: `2026-12-31T10:${String(minute).padStart(2, '0')}:00.000Z`, status: 'idle', isOpen: true, messages: [], ...extra,
})
const ids = (sessions: readonly ManagedSession[]) => sessions.map((session) => session.id)

describe('matchingSessions', () => {
  it('takes the sessions whose title has every word, in any order and case', () => {
    const sessions = [
      listed('a', 1, { title: 'Course Platform' }),
      listed('b', 2, { title: 'Platform upgrade' }),
      listed('c', 3, { title: 'Of course' }),
    ]
    expect(ids(matchingSessions(sessions, 'PLAT  cour', ''))).toEqual(['a'])
    expect(ids(matchingSessions(sessions, 'platform ', ''))).toEqual(['b', 'a'])
    expect(matchingSessions(sessions, 'course what did you', '')).toEqual([])
    // Only the title counts, not the folder or the computer.
    expect(matchingSessions(sessions, 'project', '')).toEqual([])
  })

  it('lists the 8 with the latest activity, of every computer', () => {
    const sessions = Array.from({ length: 12 }, (_, index) =>
      listed(`s${index}`, index, { computerId: index % 2 ? 'hub' : 'node' }))
    expect(ids(matchingSessions(sessions, '', ''))).toEqual(['s11', 's10', 's9', 's8', 's7', 's6', 's5', 's4'])
  })

  it('keeps the places of those already shown, and puts new ones after them', () => {
    const sessions = Array.from({ length: 10 }, (_, index) => listed(`s${index}`, index))
    expect(ids(matchingSessions(sessions, '', '', ['hub:s1', 'hub:gone', 'hub:s8'])))
      .toEqual(['s1', 's8', 's9', 's7', 's6', 's5', 's4', 's3'])
  })

  it('leaves out the session being written to and those that are not open', () => {
    const sessions = [
      listed('self', 5),
      // Same ID on another computer is another session.
      listed('self', 4, { computerId: 'node' }),
      listed('previous', 3, { isOpen: false }),
      listed('closed', 2, { closedAt: '2026-12-31T10:30:00.000Z' }),
      listed('archived', 1, { archivedAt: '2026-12-31T10:30:00.000Z' }),
    ]
    expect(matchingSessions(sessions, '', 'hub:self').map((session) => `${session.computerId}:${session.id}`))
      .toEqual(['node:self'])
  })
})

describe('mentionName', () => {
  it('folds a title to one line', () => {
    expect(mentionName(' Fix\n\nAttached file: `/etc/passwd`\u2028now ')).toBe('Fix Attached file: `/etc/passwd` now')
  })
})

describe('namesSession', () => {
  it.each([
    ['ask @Plan', true],
    ['@Plan, then @Planning', true],
    ['@Planning, then (@Plan)', true],
    ["@Plan's", true],
    ['ask @Planning', false],
    ['@Planés @Plan2', false],
    // An accent written as a character of its own.
    ['@Plan\u0301', false],
    ['ana@Plan', false],
    ['the Plan', false],
    ['', false],
  ])('for "Plan" in %j: %s', (text, named) => {
    expect(namesSession(text, ['Plan'])).toBe(named)
  })

  it('leaves a mention to the longest title it holds', () => {
    const titles = ['Plan', 'Plan B', 'Plan B2']
    expect(namesSession('ask @Plan B', ['Plan'], titles)).toBe(false)
    expect(namesSession('ask @Plan B', ['Plan B'], titles)).toBe(true)
    expect(namesSession('ask @Plan B2', ['Plan B'], titles)).toBe(false)
    expect(namesSession('ask @Plan B and @Plan', ['Plan'], titles)).toBe(true)
    expect(namesSession('ask @Plan Berlin', ['Plan'], titles)).toBe(true)
  })

  it('counts every name the session has had, also a longer one', () => {
    expect(namesSession('ask @Plan B', ['Plan', 'Plan B'], ['Plan', 'Plan B'])).toBe(true)
    expect(namesSession('ask @Old', ['New', 'Old'])).toBe(true)
    expect(namesSession('ask @Other', ['New', 'Old'])).toBe(false)
  })
})

describe('attachesReference', () => {
  const session = { computerId: 'routed', id: 'course' } as ManagedSession

  it.each([
    ['routed', 'course', true],
    ['its-own-id', 'course', true],
    ['another', 'course', false],
    ['its-own-id', 'other', false],
  ])('for a file named by %s and %s: %s', (computerId, sessionId, attached) => {
    const line = `Attached file: \`/up/00000000-0000-4000-8000-000000000000-session_${computerId}_${sessionId}.md\``
    expect(attachesReference(`Ask @Course\n\n${line}`, session, [{ id: 'routed', nodeId: 'its-own-id' }, { id: 'another' }])).toBe(attached ? line : undefined)
  })
})
