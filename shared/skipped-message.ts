/** The notice a skipped held message leaves (#1052). */
export const skippedMessageNoticePrefix = 'skipped-message:'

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
