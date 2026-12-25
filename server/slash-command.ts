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
 * Whether a send is the same recovery as a saved failure. Whether either is a
 * command comes from its stored flag and the route it came by, never from a
 * leading slash: two commands compare in their one form, with the saved
 * one's name written out, anything else as the text that was written.
 */
export function sameRecoveryText(
  saved: { content: string, command?: boolean },
  submitted: string,
  submittedCommand: boolean,
  /** Writes a saved command's name out in full, as the submitted one already is. */
  writeOut: (command: string) => string = canonicalSlashCommand,
): boolean {
  if (saved.content.trim() === submitted.trim()) return true
  return saved.command === true && submittedCommand &&
    canonicalSlashCommand(writeOut(saved.content.trim())) === canonicalSlashCommand(submitted.trim())
}
