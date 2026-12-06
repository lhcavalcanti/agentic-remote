import { describe, expect, it } from 'vitest'
import { normalizeTranscript, wordEdits, wordErrorRate } from './word-error-rate.js'

describe('word edits', () => {
  it('counts substitutions, deletions, and insertions against the normalized reference', () => {
    expect(wordEdits('Then, Lakkha Singh took the lead.', 'Then Laka Singh took the lead'))
      .toEqual({ edits: 1, words: 6 })
    expect(wordEdits('one two three', '')).toEqual({ edits: 3, words: 3 })
    expect(wordEdits('one two', 'one two three four')).toEqual({ edits: 2, words: 2 })
  })

  it('counts words heard in silence as edits against no reference words', () => {
    expect(wordEdits('', 'Thank you.')).toEqual({ edits: 2, words: 0 })
    expect(wordEdits('', '')).toEqual({ edits: 0, words: 0 })
  })

  it('keeps the existing rate and normalization', () => {
    expect(normalizeTranscript('  Olá, MUNDO! Não.  ')).toBe('olá mundo não')
    expect(wordErrorRate('one two three', 'one too three four')).toBeCloseTo(2 / 3)
    expect(wordErrorRate('', 'unexpected')).toBe(1)
  })
})
