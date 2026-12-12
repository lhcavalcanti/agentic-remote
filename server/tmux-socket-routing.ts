import { execFile, type ExecFileOptions } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

const execute = promisify(execFile)

function managedTmuxSocket(): string | undefined {
  const label = process.env.AGENTIC_REMOTE_TMUX_SOCKET?.trim()
  if (!label) return undefined
  if (label === 'default' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/u.test(label)) {
    throw new Error('AGENTIC_REMOTE_TMUX_SOCKET must be a non-default tmux socket label')
  }
  return label
}

export function launchTmuxSocket(): string | undefined {
  const managed = managedTmuxSocket()
  return process.env.AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH === '1' || !managed
    ? inheritedTmuxSocket() : managed
}

function inheritedTmuxSocket(): string | undefined {
  const inherited = /^(.+),\d+,\d+$/u.exec(process.env.TMUX ?? '')?.[1]
  // The kernel resolves a symlink before a following '..'. Lexical
  // normalization would change the server the legacy runtime reached.
  return inherited && path.isAbsolute(inherited) ? inherited : undefined
}

export function tmuxSockets(): Array<string | undefined> {
  const managed = managedTmuxSocket()
  const inherited = inheritedTmuxSocket()
  // Before cutover, keep the same server selection as a legacy tmux client.
  if (!managed) return [inherited]
  const directory = path.resolve(process.env.TMUX_TMPDIR || '/tmp', `tmux-${process.getuid?.()}`)
  const distinct = inherited && inherited !== path.join(directory, 'default') &&
    inherited !== path.join(directory, managed)
  return [undefined, ...(distinct ? [inherited] : []), managed]
}

// tmux pane/window IDs are only unique within a server. NUL cannot occur
// in argv, so scoped targets must be decoded before reaching the CLI.
export function tmuxTarget(target: string, socket?: string): string {
  return socket ? `${socket}\0${target}` : target
}

export function tmuxTargetSocket(target: string): string | undefined {
  const index = target.indexOf('\0')
  return index < 0 ? undefined : target.slice(0, index)
}

export function tmuxTargetId(target: string): string {
  return target.slice(target.indexOf('\0') + 1)
}

export function execTmux(args: string[], options?: ExecFileOptions & { socket?: string }) {
  const { socket: selected, ...execOptions } = options ?? {}
  let socket = selected
  const command = args.map((arg, index) => {
    if (args[index - 1] !== '-t' || !arg.includes('\0')) return arg
    const scoped = tmuxTargetSocket(arg)
    if (socket !== undefined && socket !== scoped) throw new Error('Cannot address multiple tmux sockets in one command')
    socket = scoped
    return tmuxTargetId(arg)
  })
  const env = { ...process.env, ...execOptions.env }
  delete env.TMUX
  delete env.TMUX_PANE
  const selector = socket ? [path.isAbsolute(socket) ? '-S' : '-L', socket] : []
  return execute('tmux', [...selector, ...command], { ...execOptions, env, encoding: 'utf8' })
}

export function detachedTmuxCommand(command: string[]): string[] {
  // tmux itself sets these variables when starting a pane, regardless of the
  // client's environment and of values supplied with new-window -e.
  return ['/usr/bin/env', '-u', 'TMUX', '-u', 'TMUX_PANE', '--', ...command]
}
