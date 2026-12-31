import { describe, expect, it } from 'vitest'
import { parseSessionReferenceFilename, sessionReferenceFilename } from './session-references.js'

const computerId = '3f0c4f0e-6a55-4d0e-9c0b-1d2f7f6f3a10'
const sessionId = 'b7a1c2d3-0000-4111-8222-333344445555'

describe('session reference file names', () => {
  it('names the session, and reads it back with and without the prefix an upload gets', () => {
    const name = sessionReferenceFilename(computerId, sessionId)
    expect(name).toBe(`session_${computerId}_${sessionId}.md`)
    expect(parseSessionReferenceFilename(name)).toEqual({ computerId, sessionId })
    expect(parseSessionReferenceFilename(`0e2b9a34-1f3c-4e7a-9a53-6a5a1f4c2b77-${name}`))
      .toEqual({ computerId, sessionId })
  })

  it('reads a session ID that holds an underscore', () => {
    expect(parseSessionReferenceFilename('session_studio_draft_2.md'))
      .toEqual({ computerId: 'studio', sessionId: 'draft_2' })
  })

  it.each([
    'notes.md',
    'session_notes.md',
    'session__.md',
    'my-session_studio_draft.md',
    'session_studio_draft.txt',
    'session_studio_../../etc/passwd.md',
    'session_studio_two words.md',
  ])('does not take %s for a reference', (name) => {
    expect(parseSessionReferenceFilename(name)).toBeUndefined()
  })
})
