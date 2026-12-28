const appOnlyNames = new Set(['cwd', 'statusline', 'footer', 'clear', 'restart', 'skill', 'skills', 'mcp'])

export function isAppOnlyQueuedCommand(content: string): boolean {
  return content.startsWith('/') &&
    appOnlyNames.has(content.slice(1).split(/\s+/, 1)[0].toLowerCase())
}

/**
 * `/model <id>` switches Copilot's model in place, without touching its
 * background work. Bare `/model` opens a picker, and more than an id is
 * something else, so only this form goes in beside background shells.
 */
export function isModelSwitchCommand(content: string): boolean {
  return modelSwitchTarget(content) !== undefined
}

/** The model a `/model <id>` command switches to. */
export function modelSwitchTarget(content: string): string | undefined {
  return /^\/model\s+(\S+)$/i.exec(content.trim())?.[1]
}
