/**
 * Where dictated text sits in a draft. The text around the span is the
 * user's; the span is replaced whole on every update, so tentative words can
 * change, and only the user's own edits around it are kept.
 */
export interface DictationSpan {
  /** The draft before the span, as the user has it now. */
  before: string
  /** The draft after the span, as the user has it now. */
  after: string
  /** The draft when dictation started. */
  original: string
  /** The selection dictation replaced; Cancel puts that text back. */
  originalSelection: [number, number]
}

export interface RenderedSpan {
  draft: string
  start: number
  end: number
}

const OPENING = /[\s([{]$/u
const CLOSING = /^[\s.,;:!?)\]}…]/u
const WORD = /[\p{L}\p{N}]/u

export function beginSpan(draft: string, selectionStart: number, selectionEnd: number): DictationSpan {
  const start = clamp(Math.min(selectionStart, selectionEnd), draft.length)
  const end = clamp(Math.max(selectionStart, selectionEnd), draft.length)
  return {
    before: draft.slice(0, start),
    after: draft.slice(end),
    original: draft,
    originalSelection: [start, end],
  }
}

/** The draft with `text` in the span, spaced from the words around it. */
export function renderSpan(span: DictationSpan, text: string): RenderedSpan {
  const separatorBefore = separatorBeforeText(span, text)
  const separatorAfter = separatorAfterText(span, text)
  const start = span.before.length + separatorBefore.length
  return {
    draft: `${span.before}${separatorBefore}${text}${separatorAfter}${span.after}`,
    start,
    end: start + text.length,
  }
}

/** Removes the span and restores what it replaced, keeping edits made around it. */
export function cancelSpan(span: DictationSpan): { draft: string; selectionStart: number; selectionEnd: number } {
  const replaced = span.original.slice(...span.originalSelection)
  return {
    draft: `${span.before}${replaced}${span.after}`,
    selectionStart: span.before.length,
    selectionEnd: span.before.length + replaced.length,
  }
}

/**
 * What the stored draft becomes when it is to hold `result`, the draft the
 * user saw, and its `selection`. `base` is the result stored last, or the
 * draft dictation started from; when the stored draft changed since then
 * (`stored`, say a failed send gave its words back), that change is kept.
 * Text added before or after stays around the result, and a change elsewhere
 * stays where it is; any other keeps the stored draft and adds what was
 * dictated and typed at its end, as a transcript is added.
 */
export function settleSpan(
  span: DictationSpan,
  stored: string,
  result: string,
  selection: [number, number],
  base = span.original,
): { draft: string; selection?: [number, number] } {
  if (stored === base) return { draft: result, selection }
  const shifted = (by: number): [number, number] => [selection[0] + by, selection[1] + by]
  if (base === '') {
    if (!result) return { draft: stored }
    const separator = paragraphSeparator(stored)
    return { draft: `${stored}${separator}${result}`, selection: shifted(stored.length + separator.length) }
  }
  if (stored.endsWith(base)) {
    const added = stored.slice(0, stored.length - base.length)
    if (!result) return { draft: added.trimEnd() }
    return { draft: `${added}${result}`, selection: shifted(added.length) }
  }
  if (stored.startsWith(base)) {
    return { draft: `${result}${stored.slice(base.length)}`, selection }
  }
  const storedWords = insertedText(span.original, base).trim()
  const wordsKept = stored.includes(storedWords)
  const theirs = changedRange(base, stored)
  const ours = changedRange(base, result)
  if (wordsKept && theirs && ours && (theirs.end < ours.start || ours.end < theirs.start)) {
    const change = stored.length - base.length
    const text = result.slice(ours.start, ours.end + result.length - base.length)
    const at = theirs.end < ours.start ? change : 0
    return {
      draft: `${stored.slice(0, ours.start + at)}${text}${stored.slice(ours.end + at)}`,
      selection: shifted(at),
    }
  }
  const inserted = insertedText(wordsKept ? base : span.original, result).trim()
  if (!inserted) return { draft: stored }
  const draft = `${stored}${paragraphSeparator(stored)}${inserted}`
  return { draft, selection: [draft.length, draft.length] }
}

/**
 * The user edited the draft while dictating. The edit is the difference
 * between the drafts; `caret`, where the textarea's caret is after it, places
 * an edit that is ambiguous by text alone, like a letter typed beside the
 * same letter. An edit beside the span keeps the dictation going; one that
 * touches the dictated words hands the text over to the user.
 */
export function rebaseSpan(
  span: DictationSpan,
  rendered: { start: number; end: number },
  previousDraft: string,
  nextDraft: string,
  caret?: number,
): DictationSpan | 'takeover' {
  const edit = changedRange(previousDraft, nextDraft, caret)
  if (!edit) return span
  const delta = nextDraft.length - previousDraft.length
  // The spaces renderSpan adds belong to neither side, unless the user edits them.
  const userAfterStart = previousDraft.length - span.after.length
  if (edit.end <= rendered.start) {
    const cut = edit.end <= span.before.length ? span.before.length : rendered.start
    return { ...span, before: nextDraft.slice(0, cut + delta) }
  }
  if (edit.start >= rendered.end) {
    return { ...span, after: nextDraft.slice(edit.start >= userAfterStart ? userAfterStart : rendered.end) }
  }
  return 'takeover'
}

/** The replaced range of `previous`, or undefined when the drafts are equal. */
function changedRange(previous: string, next: string, caret?: number): { start: number; end: number } | undefined {
  if (previous === next) return undefined
  const shorter = Math.min(previous.length, next.length)
  const suffixLimit = caret === undefined ? shorter : Math.min(shorter, Math.max(0, next.length - caret))
  let suffix = 0
  while (
    suffix < suffixLimit
    && previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) suffix += 1
  let prefix = 0
  while (prefix < shorter - suffix && previous[prefix] === next[prefix]) prefix += 1
  return { start: prefix, end: previous.length - suffix }
}

/** What `next` has in place of `previous`'s changed middle. */
function insertedText(previous: string, next: string): string {
  const shorter = Math.min(previous.length, next.length)
  let prefix = 0
  while (prefix < shorter && previous[prefix] === next[prefix]) prefix += 1
  let suffix = 0
  while (
    suffix < shorter - prefix
    && previous[previous.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) suffix += 1
  return next.slice(prefix, next.length - suffix)
}

function paragraphSeparator(text: string): string {
  return text ? text.endsWith('\n') ? '\n' : '\n\n' : ''
}

function separatorBeforeText(span: DictationSpan, text: string): string {
  return text && span.before && !OPENING.test(span.before) && !/^\s/u.test(text) ? ' ' : ''
}

function separatorAfterText(span: DictationSpan, text: string): string {
  return text && span.after && !CLOSING.test(span.after) && !/\s$/u.test(text) ? ' ' : ''
}

function clamp(value: number, length: number): number {
  return Math.max(0, Math.min(length, Number.isFinite(value) ? Math.floor(value) : length))
}

/** The words of a recording that a draft of `length` was left with, at `start`. */
export interface PlacedWords {
  text: string
  start: number
  length: number
}

/**
 * The draft with a recording's whole transcript in place of the words of it
 * that were there. Once the person edited those words or sent them, only what
 * was said after them is added, at the end.
 */
export function placeTranscript(draft: string, placed: PlacedWords, transcript: string): string {
  if (!placed.text) {
    if (draft.length === placed.length) return renderSpan(beginSpan(draft, placed.start, placed.start), transcript).draft
  } else {
    const at = nearest(draft, placed.text, placed.start)
    if (at !== undefined) return `${draft.slice(0, at)}${transcript}${draft.slice(at + placed.text.length)}`
  }
  const missing = saidAfter(placed.text, transcript)
  return missing ? `${draft}${paragraphSeparator(draft)}${missing}` : draft
}

/** Where `text` is in `draft` as whole words, nearest to `position`. */
function nearest(draft: string, text: string, position: number): number | undefined {
  let best: number | undefined
  for (let at = draft.indexOf(text); at >= 0; at = draft.indexOf(text, at + 1)) {
    if (WORD.test(draft[at - 1] ?? '') || WORD.test(draft[at + text.length] ?? '')) continue
    if (best === undefined || Math.abs(at - position) < Math.abs(best - position)) best = at
  }
  return best
}

/**
 * The words of `transcript` after the ones `text` holds. The two were heard
 * apart, so the beginning of the transcript with the fewest words different
 * from `text` is taken as those, and the shortest of equals: a word may come
 * twice, but none is left out.
 */
function saidAfter(text: string, transcript: string): string {
  const words = transcript.split(/\s+/u).filter(Boolean)
  const heard = words.map(plain)
  let row = heard.map((_, index) => index + 1)
  row.unshift(0)
  for (const [index, word] of text.split(/\s+/u).filter(Boolean).map(plain).entries()) {
    const next = [index + 1]
    for (let column = 1; column <= heard.length; column += 1) {
      next[column] = Math.min(
        next[column - 1] + 1,
        row[column] + 1,
        row[column - 1] + (heard[column - 1] === word ? 0 : 1),
      )
    }
    row = next
  }
  return words.slice(row.indexOf(Math.min(...row))).join(' ')
}

function plain(word: string): string {
  return word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}
