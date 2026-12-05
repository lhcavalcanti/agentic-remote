/** Lower case, letters and digits only, single spaces: how references and transcripts are compared. */
export function normalizeTranscript(value: string): string {
  return value
    .normalize('NFC')
    .toLocaleLowerCase('und')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function words(value: string): string[] {
  return normalizeTranscript(value).split(' ').filter(Boolean)
}

/**
 * The word-level edit distance from the reference to the hypothesis, and the
 * reference's word count. Words heard where the reference has none, as in
 * silence, are edits too.
 */
export function wordEdits(reference: string, hypothesis: string): { edits: number; words: number } {
  const expected = words(reference)
  const actual = words(hypothesis)
  const previous = Array.from({ length: actual.length + 1 }, (_, index) => index)
  for (let expectedIndex = 1; expectedIndex <= expected.length; expectedIndex += 1) {
    let diagonal = previous[0]
    previous[0] = expectedIndex
    for (let actualIndex = 1; actualIndex <= actual.length; actualIndex += 1) {
      const above = previous[actualIndex]
      const substitution = diagonal
        + (expected[expectedIndex - 1] === actual[actualIndex - 1] ? 0 : 1)
      previous[actualIndex] = Math.min(
        previous[actualIndex] + 1,
        previous[actualIndex - 1] + 1,
        substitution,
      )
      diagonal = above
    }
  }
  return { edits: previous[actual.length], words: expected.length }
}

/** Edits per reference word; any words against an empty reference count as 1. */
export function wordErrorRate(reference: string, hypothesis: string): number {
  const { edits, words: count } = wordEdits(reference, hypothesis)
  if (count === 0) return edits === 0 ? 0 : 1
  return edits / count
}
