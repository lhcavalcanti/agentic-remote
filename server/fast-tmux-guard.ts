import childProcess, { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { accessSync, constants, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import type { TestProject } from 'vitest/node'

const execute = promisify(execFile)
export const scopeVariable = 'AGENTIC_REMOTE_TEST_TMUX_SCOPE'
const receiptVariable = 'AGENTIC_REMOTE_TEST_TMUX_RECEIPT'
const fallbackReceipt = 'tmux.blocked'
const refused = 'The fast project blocked an unmocked tmux command; mock it or use an isolated real-tmux project.'
const mocks = new Set<string>()

export function allowFastTmuxMock(file: string): void {
  mocks.add(realpathSync.native(file))
}

function scopedPath(searchPath: string, shim: string): string {
  const entries = searchPath.split(path.delimiter)
  for (const [index, directory] of entries.entries()) {
    if (directory === shim) return searchPath
    // A shell may change directories before resolving a relative PATH entry.
    if (path.isAbsolute(directory)) {
      const candidate = `${directory}/tmux`
      try {
        if (!statSync(candidate).isFile()) continue
        accessSync(candidate, constants.X_OK)
        if (mocks.has(realpathSync.native(candidate))) continue
      } catch (error) {
        if (!['EACCES', 'ENOENT', 'ENOTDIR', 'ELOOP'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error
        continue
      }
    }
    entries.splice(index, 0, shim)
    return entries.join(path.delimiter)
  }
  return searchPath
}

function takeReceipt(file: string): boolean {
  try {
    unlinkSync(file)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
}

export function installFastTmuxWorker(): () => void {
  delete process.env.TMUX
  delete process.env.TMUX_PANE
  const scope = process.env[scopeVariable]
  if (!scope) throw new Error('Fast workers require a private tmux socket namespace.')
  const shim = path.join(path.dirname(scope), 'bin')
  const receiptName = `worker-${randomUUID()}.blocked`
  const receipt = path.join(shim, receiptName)
  // Attribute refusals to the suite that launched them, not parallel workers.
  process.env[receiptVariable] = receiptName
  const defaults = {
    PATH: process.env.PATH,
    TMUX_TMPDIR: scope,
    [scopeVariable]: scope,
    [receiptVariable]: receiptName,
  }
  const prototype = childProcess.ChildProcess.prototype as childProcess.ChildProcess & {
    spawn(options: { envPairs: string[] }): number
  }
  const spawn = prototype.spawn
  prototype.spawn = function (options) {
    for (const [name, value] of Object.entries(defaults)) {
      if (value !== undefined && !options.envPairs.some((pair) => pair.startsWith(`${name}=`))) {
        options.envPairs.push(`${name}=${value}`)
      }
    }
    const index = options.envPairs.findIndex((pair) => pair.startsWith('PATH='))
    if (index >= 0) {
      options.envPairs[index] = `PATH=${scopedPath(options.envPairs[index].slice(5), shim)}`
    }
    return spawn.call(this, options)
  }

  function scopedOptions<O extends childProcess.CommonOptions>(options?: O) {
    const env = { ...options?.env ?? process.env }
    for (const [name, value] of Object.entries(defaults)) env[name] ??= value
    if (env.PATH !== undefined) env.PATH = scopedPath(env.PATH, shim)
    return { ...options, env }
  }

  const { execFileSync, execSync, spawnSync } = childProcess
  for (const [name, run] of [['execFileSync', execFileSync], ['spawnSync', spawnSync]] as const) {
    Object.assign(childProcess, {
      [name]: (file: string, args?: readonly string[] | childProcess.CommonOptions, options?: childProcess.CommonOptions) =>
        Reflect.apply(run, childProcess, [file, Array.isArray(args) ? args : [],
          scopedOptions((Array.isArray(args) ? options : args ?? options) as childProcess.CommonOptions | undefined)]),
    })
  }
  childProcess.execSync = ((command: string, options?: childProcess.ExecSyncOptions) =>
    execSync(command, scopedOptions(options))) as typeof execSync
  syncBuiltinESMExports()

  return () => {
    const suiteRefused = takeReceipt(receipt)
    const untaggedRefusal = takeReceipt(path.join(shim, fallbackReceipt))
    if (suiteRefused || untaggedRefusal) throw new Error(refused)
  }
}

async function survivingProcesses(scope: string, started: number, platform: NodeJS.Platform) {
  const uid = process.getuid?.()
  if (uid === undefined) return []

  const linux = platform === 'linux'
  const { stdout } = await execute('ps', ['-ax', '-o', 'pid=,uid=,stat=,etime=,comm='], { timeout: 5_000 })
  const marker = `${scopeVariable}=${scope}`
  const age = Math.ceil((performance.now() - started) / 1000)
  const candidates = stdout.split('\n').flatMap((line) => {
    const fields = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+([\d:-]+)\s+(.+)\s*$/u.exec(line)
    if (!fields) return []
    const [, pid, owner, state, elapsed, command] = fields
    const [days, clock] = elapsed.includes('-') ? elapsed.split('-', 2) : ['0', elapsed]
    const seconds = Number(days) * 86_400 + clock.split(':').reduce((total, part) => total * 60 + Number(part), 0)
    const tmux = /^tmux(?:$|[-.:])/u.test(path.basename(command))
    return Number(owner) === uid && !/^[XZ]/u.test(state) && seconds <= age
      ? [{ pid, tmux }] : []
  })

  return (await Promise.all(candidates.map(async (candidate) => {
    const { pid } = candidate
    if (linux) {
      try {
        const env = await readFile(`/proc/${pid}/environ`, 'utf8')
        return env.split('\0').includes(marker) ? candidate : undefined
      } catch (error) {
        if (['EACCES', 'ENOENT', 'EPERM', 'ESRCH'].includes((error as NodeJS.ErrnoException).code ?? '')) return undefined
        throw error
      }
    }

    try {
      const { stdout: command } = await execute('ps', ['eww', '-p', pid, '-o', 'command='], { timeout: 5_000 })
      return command.split(/\s+/u).includes(marker) ? candidate : undefined
    } catch (error) {
      if ((error as { code?: number }).code === 1) return undefined
      throw error
    }
  }))).filter((candidate) => candidate !== undefined)
}

/**
 * Prevent accidental use of the host tmux server. This is not a sandbox:
 * deliberate bypasses (env -i, an explicit -S outside the namespace, or a
 * kernel-level escape) are out of scope.
 */
export function createFastTmuxGuard(env: NodeJS.ProcessEnv = {}, platform = process.platform) {
  const started = performance.now()
  const root = mkdtempSync(path.join(realpathSync('/tmp'), 'ar-fast-tmux-'))
  const socketRoot = path.join(root, 'socket')
  const bin = path.join(root, 'bin')
  const shim = path.join(bin, 'tmux')
  try {
    if (Buffer.byteLength(path.join(socketRoot, `tmux-${process.getuid?.()}`, 'default')) >= 108) {
      throw new Error('The fast tmux scratch socket path is too long.')
    }
    mkdirSync(socketRoot, { mode: 0o700 })
    mkdirSync(bin, { mode: 0o700 })
    writeFileSync(shim, `#!/bin/sh
receipt=\${${receiptVariable}:-${fallbackReceipt}}
case "$receipt" in *[!a-zA-Z0-9_.-]*|.*) receipt=${fallbackReceipt} ;; esac
printf '.' >> "\${0%/*}/$receipt"
printf '%s\\n' '${refused}' >&2
exit 126
`, { mode: 0o700 })
    accessSync(shim, constants.X_OK)
    allowFastTmuxMock(shim)
    // Detect transient socket-directory entries even if they are gone at close.
    utimesSync(socketRoot, 0, 0)
  } catch (error) {
    rmSync(root, { recursive: true, force: true })
    throw error
  }
  const initial = lstatSync(socketRoot, { bigint: true })

  return {
    root,
    socketRoot,
    env: {
      ...env,
      PATH: `${bin}${path.delimiter}${env.PATH ?? process.env.PATH ?? '/usr/bin:/bin'}`,
      TMUX: undefined,
      TMUX_PANE: undefined,
      TMUX_TMPDIR: socketRoot,
      [scopeVariable]: socketRoot,
      [receiptVariable]: fallbackReceipt,
    },
    async finish() {
      let survivors = await survivingProcesses(socketRoot, started, platform)
      if (survivors.length && survivors.every(({ tmux }) => !tmux)) {
        await delay(100)
        survivors = await survivingProcesses(socketRoot, started, platform)
      }
      const current = lstatSync(socketRoot, { bigint: true })
      if (current.dev !== initial.dev || current.ino !== initial.ino || !current.isDirectory()) {
        throw new Error(`The fast tmux scratch socket namespace was replaced: ${socketRoot}`)
      }
      const empty = readdirSync(socketRoot).length === 0
      const touched = !empty || current.mtimeNs !== initial.mtimeNs
      const blocked = readdirSync(bin).some((name) => name.endsWith('.blocked'))
      if (survivors.length) {
        const processes = survivors.map(({ pid, tmux }) => `surviving ${tmux ? 'tmux' : 'fast-test'} process ${pid}`)
        throw new Error(`Fast tests left ${processes.join(', ')}; retained ${socketRoot}`)
      }
      if (empty) rmSync(root, { recursive: true, force: true })
      if (touched) throw new Error(`The fast tmux scratch socket namespace was used: ${socketRoot}`)
      if (blocked) throw new Error(refused)
    },
  }
}

export default function setup(project: TestProject): void {
  const guard = createFastTmuxGuard(project.config.env)
  project.config.env = { ...guard.env, TMUX: '', TMUX_PANE: '' }
  project.vitest.onClose(guard.finish)
}
