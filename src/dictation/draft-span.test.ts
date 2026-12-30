import { describe, expect, it } from 'vitest'
import { beginSpan, cancelSpan, placeTranscript, rebaseSpan, renderSpan, settleSpan, type DictationSpan } from './draft-span'

describe('draft span rendering', () => {
  it('starts at the caret and spaces dictated text from the words around it', () => {
    const span = beginSpan('Fix the bug today', 7, 7)
    expect(renderSpan(span, 'login')).toEqual({ draft: 'Fix the login bug today', start: 8, end: 13 })
  })

  it('adds no space at the start of an empty draft or next to existing spaces', () => {
    expect(renderSpan(beginSpan('', 0, 0), 'hello')).toEqual({ draft: 'hello', start: 0, end: 5 })
    expect(renderSpan(beginSpan('Note: ', 6, 6), 'hello')).toEqual({ draft: 'Note: hello', start: 6, end: 11 })
    expect(renderSpan(beginSpan('a  b', 2, 2), 'x')).toEqual({ draft: 'a x b', start: 2, end: 3 })
  })

  it('keeps punctuation and brackets against the dictated words', () => {
    expect(renderSpan(beginSpan('Say .', 4, 4), 'hello').draft).toBe('Say hello.')
    expect(renderSpan(beginSpan('Call ()', 6, 6), 'me').draft).toBe('Call (me)')
  })

  it('renders nothing extra while there is no text yet', () => {
    expect(renderSpan(beginSpan('ab', 1, 1), '')).toEqual({ draft: 'ab', start: 1, end: 1 })
  })

  it('replaces a selection, and Cancel restores it with its selection', () => {
    const span = beginSpan('Send the old words now', 9, 18)
    expect(renderSpan(span, 'new').draft).toBe('Send the new now')
    expect(cancelSpan(span)).toEqual({ draft: 'Send the old words now', selectionStart: 9, selectionEnd: 18 })
  })
})

describe('rebasing a span on edits made while dictating', () => {
  // The caret is after "there ", so the dictated words need a space only after them.
  const span = beginSpan('Hi there friend', 9, 9)
  const rendered = renderSpan(span, 'my good')
  const rebased = (next: string, caret: number) => rebaseSpan(span, rendered, rendered.draft, next, caret)

  it('keeps an edit made before the dictated text', () => {
    expect(rendered.draft).toBe('Hi there my good friend')
    const next = rebased('Hello there my good friend', 5)
    expect(next).toMatchObject({ before: 'Hello there ', after: 'friend' })
    expect(renderSpan(next as DictationSpan, 'my good friends').draft).toBe('Hello there my good friends friend')
  })

  it('keeps an edit made after the dictated text', () => {
    const draft = 'Hi there my good friend!'
    expect(rebased(draft, draft.length)).toMatchObject({ before: 'Hi there ', after: 'friend!' })
  })

  it('hands the text over when an edit touches the dictated words', () => {
    expect(rebased('Hi there my food friend', 13)).toBe('takeover')
    expect(rebased('Hi there friend', 9)).toBe('takeover')
  })

  it('reads typing at either edge of the dictated words from the caret', () => {
    // "m" typed before "my", the same letter as the first dictated one.
    expect(rebased('Hi there mmy good friend', 10)).toMatchObject({ before: 'Hi there m', after: 'friend' })
    // "d" typed after "good", the same letter as the last dictated one.
    expect(rebased('Hi there my goodd friend', 17)).toMatchObject({ before: 'Hi there ', after: 'd friend' })
  })

  it('treats a deleted space beside the dictated words as an edit beside them', () => {
    expect(rebased('Hi theremy good friend', 8)).toMatchObject({ before: 'Hi there', after: 'friend' })
    expect(rebased('Hi there my goodfriend', 16)).toMatchObject({ before: 'Hi there ', after: 'friend' })
  })

  it('keeps edits made beside the dictated words when it is cancelled', () => {
    const next = rebased('Hello there my good friend', 5) as DictationSpan
    expect(cancelSpan(next)).toEqual({ draft: 'Hello there friend', selectionStart: 12, selectionEnd: 12 })
    const replacing = beginSpan('Send the old words now', 9, 18)
    const shown = renderSpan(replacing, 'new')
    const edited = rebaseSpan(replacing, shown, shown.draft, 'Please Send the new now', 7) as DictationSpan
    expect(cancelSpan(edited)).toEqual({ draft: 'Please Send the old words now', selectionStart: 16, selectionEnd: 25 })
  })
})

describe('settling a span into a stored draft that changed while dictating', () => {
  it('stores what the user saw when the stored draft did not change', () => {
    const span = beginSpan('Fix the bug', 8, 8)
    expect(settleSpan(span, 'Fix the bug', 'Fix the login bug', [13, 13]))
      .toEqual({ draft: 'Fix the login bug', selection: [13, 13] })
  })

  it('puts the dictated words after text restored into an empty draft', () => {
    // A send that failed while dictating gave its words back to the draft.
    const span = beginSpan('', 0, 0)
    expect(settleSpan(span, 'Sent first', 'spoken words', [12, 12]))
      .toEqual({ draft: 'Sent first\n\nspoken words', selection: [24, 24] })
    // As a transcript is added: one blank line apart.
    expect(settleSpan(span, 'Sent first\n', 'spoken words', [12, 12]))
      .toEqual({ draft: 'Sent first\n\nspoken words', selection: [24, 24] })
  })

  it('keeps text added before or after the draft dictation started from', () => {
    const span = beginSpan('Draft', 5, 5)
    expect(settleSpan(span, 'Sent first\n\nDraft', 'Draft spoken', [12, 12]))
      .toEqual({ draft: 'Sent first\n\nDraft spoken', selection: [24, 24] })
    expect(settleSpan(span, 'Draft\n\n/uploads/a.png', 'Draft spoken', [12, 12]))
      .toEqual({ draft: 'Draft spoken\n\n/uploads/a.png', selection: [12, 12] })
  })

  it('adds only what was dictated and typed to a draft replaced while dictating', () => {
    const span = beginSpan('Old words here', 9, 9)
    expect(settleSpan(span, 'Rewritten', 'Old words spoken here', [16, 16]))
      .toEqual({ draft: 'Rewritten\n\nspoken', selection: [17, 17] })
  })

  it('goes on from what it last stored, keeping a change made in between', () => {
    const span = beginSpan('Note:', 5, 5)
    // Stored so far as "Note: one", before a failed send gave its words back.
    expect(settleSpan(span, 'Sent first\n\nNote: one', 'Note: one two', [13, 13], 'Note: one'))
      .toEqual({ draft: 'Sent first\n\nNote: one two', selection: [25, 25] })
    expect(settleSpan(span, 'Note: one\n\n/uploads/a.png', 'Note: one two', [13, 13], 'Note: one'))
      .toEqual({ draft: 'Note: one two\n\n/uploads/a.png', selection: [13, 13] })
    // The change is still there the next time, and in another place than the words.
    expect(settleSpan(span, 'Remember: one', 'Note: one two', [13, 13], 'Note: one'))
      .toEqual({ draft: 'Remember: one two', selection: [17, 17] })
    expect(settleSpan(span, 'Sent first\n\nNote: one', 'Note:', [5, 5], 'Note: one'))
      .toEqual({ draft: 'Sent first\n\nNote:', selection: [17, 17] })
  })

  it('adds every dictated word again when the ones stored so far are gone', () => {
    const span = beginSpan('', 0, 0)
    expect(settleSpan(span, 'Sent first', 'one two three', [13, 13], 'one two'))
      .toEqual({ draft: 'Sent first\n\none two three', selection: [25, 25] })
    expect(settleSpan(span, 'Sent first\n\none two', '', [0, 0], 'one two')).toEqual({ draft: 'Sent first' })
  })

  it('leaves a changed draft alone when nothing was added', () => {
    const span = beginSpan('Old words', 9, 9)
    expect(settleSpan(span, 'Rewritten', 'Old words', [9, 9])).toEqual({ draft: 'Rewritten' })
    expect(settleSpan(beginSpan('', 0, 0), 'Sent first', '', [0, 0])).toEqual({ draft: 'Sent first' })
  })
})

describe('putting a recovered transcript into a draft', () => {
  const placed = { text: 'ship the notes', start: 6, length: 27 }

  it('replaces the words of it that are there', () => {
    expect(placeTranscript('Note: ship the notes today.', placed, 'Ship the release notes, then rest,'))
      .toBe('Note: Ship the release notes, then rest, today.')
    // Also beside edits, and at the place they were dictated.
    expect(placeTranscript('PS: Note: ship the notes!', placed, 'Ship the release notes')).toBe('PS: Note: Ship the release notes!')
    expect(placeTranscript('one, one', { text: 'one', start: 5, length: 8 }, 'One two')).toBe('one, One two')
  })

  it('puts it at the caret when none of it was there yet', () => {
    expect(placeTranscript('Please the bug', { text: '', start: 7, length: 14 }, 'fix')).toBe('Please fix the bug')
    expect(placeTranscript('', { text: '', start: 0, length: 0 }, 'All of it')).toBe('All of it')
    expect(placeTranscript('Written since', { text: '', start: 0, length: 0 }, 'All of it')).toBe('Written since\n\nAll of it')
  })

  it('adds only what is missing once the words were edited, keeping the edit', () => {
    expect(placeTranscript('Note: ship THOSE notes', placed, 'Ship the notes, and then rest.'))
      .toBe('Note: ship THOSE notes\n\nand then rest.')
    expect(placeTranscript('Note: ship THOSE notes', placed, 'Ship the notes.')).toBe('Note: ship THOSE notes')
    // Sent meanwhile: the rest is still to be sent.
    expect(placeTranscript('', placed, 'Ship the notes and rest')).toBe('and rest')
  })

  it('repeats a word rather than leave one out where the two were heard differently', () => {
    const guessed = { text: 'ship the note is', start: 0, length: 16 }
    expect(placeTranscript('edited', guessed, 'Ship the notes and then rest')).toBe('edited\n\nnotes and then rest')
    // A short word is not looked for inside another one.
    expect(placeTranscript('other', { text: 'the', start: 0, length: 3 }, 'The end')).toBe('other\n\nend')
  })
})
