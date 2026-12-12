import { execFile, type ExecFileOptions } from 'node:child_process'
import { lstat, realpath } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { noTmuxServer, socketIdentity } from './tmux-errors.js'

const execute = promisify(execFile)
const PATH_SOCKET = 'path:'

/** A captured launch destination, including an explicit default socket. */
export interface TmuxLaunchScope {
  socket: string | undefined
}

function managedTmuxSocket(): string | undefined {
  const label = process.env.AGENTIC_REMOTE_TMUX_SOCKET?.trim()
  if (!label) return undefined
  if (label === 'default' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/u.test(label)) {
    throw new Error('AGENTIC_REMOTE_TMUX_SOCKET must be a non-default tmux socket label')
  }
  return label
}

export async function launchTmuxSocket(): Promise<string | undefined> {
  const managed = managedTmuxSocket()
  return process.env.AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH === '1' || !managed
    ? legacyTmuxSocket(managed) : managed
}

async function legacyTmuxSocket(managed?: string): Promise<string | undefined> {
  // With no -S or -L, tmux takes everything before the first comma, also
  // accepting a bare pathname. Do not normalize the path passed to -S.
  const [inherited] = (process.env.TMUX ?? '').split(',', 1)
  if (!inherited) return undefined
  const socket = `${PATH_SOCKET}${inherited}`
  if (!managed) return socket
  const uid = process.getuid?.()
  if (uid === undefined) return socket
  const root = await realpath(process.env.TMUX_TMPDIR || '/tmp').catch(() => undefined)
  if (!root) return socket
  const directory = path.join(root, `tmux-${uid}`)
  // tmux's label lookup rejects symlinks, foreign owners, and unsafe
  // permissions on this directory even if -S can reach its socket.
  const labelDirectory = await lstat(directory).catch(() => undefined)
  if (!labelDirectory?.isDirectory() || labelDirectory.uid !== uid || (labelDirectory.mode & 0o007) !== 0) {
    return socket
  }
  const [identity, ...labelled] = await Promise.all(
    [inherited, path.join(directory, 'default'), path.join(directory, managed)]
      .map((candidate) => socketIdentity(candidate).catch(() => undefined)),
  )
  // Give paused launches and discovery the same key for the default socket.
  // When the inherited socket is already managed, pause launches on default.
  return identity !== undefined && labelled.includes(identity) ? undefined : socket
}

export async function tmuxSockets(): Promise<Array<string | undefined>> {
  const managed = managedTmuxSocket()
  const legacy = await legacyTmuxSocket(managed)
  // Before cutover, keep the same server selection as a legacy tmux client.
  if (!managed) return [legacy]
  return [undefined, ...(legacy === undefined ? [] : [legacy]), managed]
}

export function isTmuxSocketLabel(socket: string | undefined): boolean {
  return socket !== undefined && !socket.startsWith(PATH_SOCKET)
}

export function noServerOnTmuxSocket(error: unknown, socket?: string): Promise<boolean> {
  return socket?.startsWith(PATH_SOCKET)
    ? noTmuxServer(error, socket.slice(PATH_SOCKET.length))
    : noTmuxServer(error)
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
  const selector = socket === undefined ? [] : isTmuxSocketLabel(socket)
    ? ['-L', socket] : ['-S', socket.slice(PATH_SOCKET.length)]
  return execute('tmux', [...selector, ...command], { ...execOptions, env, encoding: 'utf8' })
}

export function detachedTmuxCommand(command: string[]): string[] {
  // tmux itself sets these variables when starting a pane, regardless of the
  // client's environment and of values supplied with new-window -e.
  return ['/usr/bin/env', '-u', 'TMUX', '-u', 'TMUX_PANE', '--', ...command]
}
