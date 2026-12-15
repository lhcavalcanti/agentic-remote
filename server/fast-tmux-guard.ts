import { execFile } from 'node:child_process'
import { accessSync, constants, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import type { TestProject } from 'vitest/node'

const execute = promisify(execFile)
export const scopeVariable = 'AGENTIC_REMOTE_TEST_TMUX_SCOPE'
const refused = 'The fast project blocked an unmocked tmux command; mock it or use an isolated real-tmux project.'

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
printf '.' >> "$0.blocked"
printf '%s\\n' '${refused}' >&2
exit 126
`, { mode: 0o700 })
    accessSync(shim, constants.X_OK)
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
      const blocked = existsSync(`${shim}.blocked`)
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
