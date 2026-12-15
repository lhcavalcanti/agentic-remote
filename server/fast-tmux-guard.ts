import childProcess from 'node:child_process'
import { accessSync, appendFileSync, constants, copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const blocked = 'The fast project blocked an unmocked tmux command; mock it or use an isolated real-tmux project.'
const fallbackPath = '/usr/bin:/bin'
// A child's PATH must still refuse tmux after the test has collected its receipt.
const blocker = path.join(import.meta.dirname, 'fast-test-bin', 'tmux')
const blockerDirectory = path.dirname(blocker)
const shims = new Set<string>()

export function allowFastTmuxShim(file: string): void {
  shims.add(realpathSync(file))
}

function resolveExecutable(file: string, searchPath: string, cwd: string) {
  const paths = file.includes('/') ? [file] : searchPath.split(path.delimiter).map((dir) =>
    dir ? `${dir}/${file}` : file,
  )
  for (const [index, candidate] of paths.entries()) {
    const absolute = path.isAbsolute(candidate) ? candidate : `${cwd}/${candidate}`
    try {
      if (!statSync(absolute).isFile()) continue
      accessSync(absolute, constants.X_OK)
      return { file: realpathSync(absolute), index }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'ENOENT' && code !== 'ENOTDIR' && code !== 'EACCES') throw error
    }
  }
}

export function installFastTmuxGuard(worker?: { directory: string; lifetimeFd?: number }): () => void {
  accessSync(blocker, constants.X_OK)
  const tempRoot = realpathSync(tmpdir())
  if (tempRoot.includes(path.delimiter) || blockerDirectory.includes(path.delimiter)) {
    throw new Error('The fast tmux guard requires paths that do not contain the PATH delimiter.')
  }
  const directory = worker ? path.join(worker.directory, 'recorder') : mkdtempSync(path.join(tempRoot, 'fast-tmux-guard-'))
  if (worker) mkdirSync(directory, { recursive: true })
  const recorder = path.join(directory, 'tmux')
  const receipt = `${recorder}.blocked`
  const guardPath = `${directory}${path.delimiter}${blockerDirectory}`
  try {
    copyFileSync(blocker, recorder)
    accessSync(recorder, constants.X_OK)
    writeFileSync(receipt, '', { mode: 0o600 })
  } catch (error) {
    if (!worker) rmSync(directory, { recursive: true, force: true })
    throw new Error('The fast tmux guard requires a writable, executable TMPDIR.', { cause: error })
  }
  const originalPath = process.env.PATH
  let firstAttempt: Error | undefined
  process.env.PATH = `${guardPath}${path.delimiter}${originalPath ?? fallbackPath}`

  function guardedFile(file: string, searchPath: string, cwd: string): string {
    if (path.basename(file) !== 'tmux') return file
    const executable = resolveExecutable(file, searchPath, cwd)
    if (executable && shims.has(executable.file)) return executable.file
    const error = new Error(blocked)
    firstAttempt ??= error
    appendFileSync(receipt, '.')
    throw error
  }

  function guardedPath(searchPath: string, cwd: string): string {
    if (searchPath === guardPath || searchPath.startsWith(`${guardPath}${path.delimiter}`)) return searchPath
    const executable = resolveExecutable('tmux', searchPath, cwd)
    if (executable && shims.has(executable.file)) {
      const entries = searchPath.split(path.delimiter)
      const next = executable.index + 1
      if (entries[next] !== directory || entries[next + 1] !== blockerDirectory) {
        entries.splice(next, 0, directory, blockerDirectory)
      }
      return entries.join(path.delimiter)
    }
    return `${guardPath}${path.delimiter}${searchPath}`
  }

  function guardedStdio(stdio?: childProcess.StdioOptions): childProcess.StdioOptions | undefined {
    if (worker?.lifetimeFd === undefined) return stdio
    const descriptors = typeof stdio === 'string' ? [stdio, stdio, stdio] : [...stdio ?? []]
    while (descriptors.length < 3) descriptors.push('pipe')
    return [...descriptors, worker.lifetimeFd]
  }

  // Node's async exec, execFile, fork and spawn converge at this dispatch.
  const prototype = childProcess.ChildProcess.prototype as childProcess.ChildProcess & {
    spawn(options: { file: string; cwd?: string; envPairs: string[]; stdio?: childProcess.StdioOptions }): number
  }
  const spawn = prototype.spawn
  prototype.spawn = function (options) {
    const cwd = options.cwd ?? process.cwd()
    const index = options.envPairs.findIndex((pair) => pair.startsWith('PATH='))
    const searchPath = options.envPairs[index]?.slice(5) ?? fallbackPath
    options.file = guardedFile(options.file, searchPath, cwd)
    options.envPairs[index < 0 ? options.envPairs.length : index] = `PATH=${guardedPath(searchPath, cwd)}`
    options.stdio = guardedStdio(options.stdio)
    return spawn.call(this, options)
  }

  function syncOptions<O extends childProcess.CommonOptions & { stdio?: childProcess.StdioOptions }>(options: O | undefined) {
    const cwd = options?.cwd instanceof URL ? fileURLToPath(options.cwd) : options?.cwd ?? process.cwd()
    const env = options?.env ?? process.env
    const searchPath = env.PATH ?? fallbackPath
    return {
      cwd,
      searchPath,
      options: { ...options, stdio: guardedStdio(options?.stdio), env: { ...env, PATH: guardedPath(searchPath, cwd) } },
    }
  }

  const { execFileSync, execSync, spawnSync } = childProcess
  for (const [name, run] of [['execFileSync', execFileSync], ['spawnSync', spawnSync]] as const) {
    const guarded = (file: string, args?: readonly string[] | childProcess.CommonSpawnOptions, options?: childProcess.CommonSpawnOptions) => {
      const argv = Array.isArray(args) ? args : []
      const context = syncOptions((Array.isArray(args) ? options : args ?? options) as childProcess.CommonSpawnOptions | undefined)
      const executable = guardedFile(file, context.searchPath, context.cwd)
      const launch = path.basename(file) === 'tmux' ? { ...context.options, shell: false } : context.options
      return Reflect.apply(run, childProcess, [executable, argv, launch])
    }
    Object.assign(childProcess, { [name]: guarded })
  }
  childProcess.execSync = ((command: string, options?: childProcess.ExecSyncOptions) =>
    execSync(command, syncOptions(options).options)) as typeof execSync
  syncBuiltinESMExports()

  return () => {
    if (worker) {
      if (firstAttempt) throw firstAttempt
      if (statSync(receipt).size > 0) throw new Error(blocked)
      return
    }
    prototype.spawn = spawn
    Object.assign(childProcess, { execFileSync, execSync, spawnSync })
    syncBuiltinESMExports()
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
    shims.clear()
    const shimAttempted = statSync(receipt).size > 0
    rmSync(directory, { recursive: true, force: true })
    if (firstAttempt) throw firstAttempt
    if (shimAttempted) throw new Error(blocked)
  }
}
