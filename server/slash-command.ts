// A slash command's name, and its argument kept exactly as it was written
// after the one whitespace character that separates them.
export function slashCommandParts(command: string): { name: string; argument: string } {
  const body = command.slice(1)
  const name = body.split(/\s+/, 1)[0] ?? ''
  return { name, argument: body.slice(name.length).replace(/^\s/, '') }
}

// The command as it is typed: the name, then one space and the argument.
export function typedSlashCommand(name: string, argument: string): string {
  return `/${name}${argument ? ` ${argument}` : ''}`
}

/**
 * A command's one form (#1069), given from the moment it arrives: the failure,
 * the queue, every comparison and the terminal's length check then all see
 * the same text. The argument is untouched.
 */
export function canonicalSlashCommand(command: string): string {
  const { name, argument } = slashCommandParts(command)
  return typedSlashCommand(name, argument)
}

/**
 * Whether two texts are the same recovery: commands compared in their one
 * form, anything else as trimmed text.
 */
export function sameRecoveryText(saved: string, submitted: string): boolean {
  const a = saved.trim()
  const b = submitted.trim()
  return a.startsWith('/') && b.startsWith('/')
    ? canonicalSlashCommand(a) === canonicalSlashCommand(b)
    : a === b
}
