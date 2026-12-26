/**
 * The notice a skipped held message leaves (#1052). Its ID names the failure
 * it answered, so every window can let go of its own copy of that failure,
 * not only the one that pressed Skip.
 */
export const skippedMessageNoticePrefix = 'skipped-message:'

export function skippedMessageNoticeId(failedAt: string, unique: string): string {
  return `${skippedMessageNoticePrefix}${unique}:${failedAt}`
}

/** The failure a skip notice answered, from its ID; a failure token may hold colons. */
export function skippedFailure(id: string): string | undefined {
  if (!id.startsWith(skippedMessageNoticePrefix)) return undefined
  const rest = id.slice(skippedMessageNoticePrefix.length)
  const separator = rest.indexOf(':')
  return separator < 0 ? undefined : rest.slice(separator + 1) || undefined
}

/**
 * A message's text quoted exactly as written: a fence longer than any run of
 * backticks inside it, so nothing in it renders as Markdown.
 */
function quotedText(text: string): string {
  // No spread: a text can hold more backtick runs than a call takes arguments.
  let longest = 0
  for (const run of text.matchAll(/`+/g)) longest = Math.max(longest, run[0].length)
  const fence = '`'.repeat(Math.max(2, longest) + 1)
  return `${fence}text\n${text}\n${fence}`
}

export function skippedMessageNotice(content: string, uncertain: boolean): string {
  const lead = uncertain
    ? 'You skipped a message that may already have arrived.'
    : 'You skipped a message that was not sent.'
  return `${lead} Its text, in case you need it:\n\n${quotedText(content)}`
}

/** The text a skip notice quotes, exactly as it was written. */
export function skippedMessageText(notice: string): string | undefined {
  const body = notice.indexOf(' Its text, in case you need it:\n\n')
  if (body < 0) return undefined
  const quoted = notice.slice(body + ' Its text, in case you need it:\n\n'.length)
  const fence = /^`+/.exec(quoted)?.[0]
  if (!fence || !quoted.startsWith(`${fence}text\n`) || !quoted.endsWith(`\n${fence}`)) return undefined
  const text = quoted.slice(fence.length + 5, -fence.length - 1)
  return skippedMessageNotice(text, false) === notice || skippedMessageNotice(text, true) === notice ? text : undefined
}
