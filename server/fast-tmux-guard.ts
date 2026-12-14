import childProcess from 'node:child_process'
import { accessSync, constants, existsSync, mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const blocked = 'The fast project blocked an unmocked tmux command; mock it or use an isolated real-tmux project.'
const fallbackPath = '/usr/bin:/bin'
const shims = new Set<string>()

export function allowFastTmuxShim(file: string): void {
  shims.add(realpathSync(file))
}

function resolveExecutable(file: string, searchPath: string, cwd: string): string | undefined {
  const paths = file.includes('/') ? [file] : searchPath.split(path.delimiter).map((dir) =>
    dir ? `${dir}/${file}` : file,
  )
  for (const candidate of paths) {
    const absolute = path.isAbsolute(candidate) ? candidate : `${cwd}/${candidate}`
    try {
      if (!statSync(absolute).isFile()) continue
      accessSync(absolute, constants.X_OK)
      return realpathSync(absolute)
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'ENOENT' && code !== 'ENOTDIR' && code !== 'EACCES') throw error
    }
  }
}

export function installFastTmuxGuard(): () => void {
  const directory = mkdtempSync(path.join(tmpdir(), 'fast-tmux-guard-'))
  const shim = path.join(directory, 'tmux')
  const originalPath = process.env.PATH
  writeFileSync(shim, `#!/bin/sh
: > "$0.blocked"
printf '%s\\n' '${blocked}' >&2
exit 126
`, { mode: 0o700 })
  const shimPath = realpathSync(shim)
  let firstAttempt: Error | undefined
  process.env.PATH = `${directory}${path.delimiter}${originalPath ?? fallbackPath}`

  function guardedFile(file: string, searchPath: string, cwd: string): string {
    if (path.basename(file) !== 'tmux') return file
    const executable = resolveExecutable(file, searchPath, cwd)
    if (executable && shims.has(executable)) return executable
    const error = new Error(blocked)
    firstAttempt ??= error
    throw error
  }

  function guardedPath(searchPath: string, cwd: string): string {
    if (searchPath === directory || searchPath.startsWith(`${directory}${path.delimiter}`)) return searchPath
    const executable = resolveExecutable('tmux', searchPath, cwd)
    if (!executable || executable === shimPath || shims.has(executable)) return searchPath
    return `${directory}${path.delimiter}${searchPath}`
  }

  // Node's async exec, execFile, fork and spawn converge at this dispatch.
  const prototype = childProcess.ChildProcess.prototype as childProcess.ChildProcess & {
    spawn(options: { file: string; cwd?: string; envPairs: string[] }): number
  }
  const spawn = prototype.spawn
  prototype.spawn = function (options) {
    const cwd = options.cwd ?? process.cwd()
    const index = options.envPairs.findIndex((pair) => pair.startsWith('PATH='))
    const searchPath = options.envPairs[index]?.slice(5) ?? fallbackPath
    options.file = guardedFile(options.file, searchPath, cwd)
    const safePath = guardedPath(searchPath, cwd)
    if (safePath !== searchPath) {
      if (index < 0) options.envPairs.push(`PATH=${safePath}`)
      else options.envPairs[index] = `PATH=${safePath}`
    }
    return spawn.call(this, options)
  }

  function syncOptions<O extends childProcess.CommonOptions>(options: O | undefined) {
    const cwd = options?.cwd instanceof URL ? fileURLToPath(options.cwd) : options?.cwd ?? process.cwd()
    const env = options?.env ?? process.env
    const searchPath = env.PATH ?? fallbackPath
    const safePath = guardedPath(searchPath, cwd)
    return {
      cwd,
      searchPath,
      options: safePath === searchPath ? options : { ...options, env: { ...env, PATH: safePath } },
    }
  }

  const { execFileSync, execSync, spawnSync } = childProcess
  for (const [name, run] of [['execFileSync', execFileSync], ['spawnSync', spawnSync]] as const) {
    const guarded = (file: string, args?: readonly string[] | childProcess.CommonSpawnOptions, options?: childProcess.CommonSpawnOptions) => {
      const argv = Array.isArray(args) ? args : []
      const context = syncOptions((Array.isArray(args) ? options : args ?? options) as childProcess.CommonSpawnOptions | undefined)
      return Reflect.apply(run, childProcess, [guardedFile(file, context.searchPath, context.cwd), argv, context.options])
    }
    Object.assign(childProcess, { [name]: guarded })
  }
  childProcess.execSync = ((command: string, options?: childProcess.ExecSyncOptions) =>
    execSync(command, syncOptions(options).options)) as typeof execSync
  syncBuiltinESMExports()

  return () => {
    prototype.spawn = spawn
    Object.assign(childProcess, { execFileSync, execSync, spawnSync })
    syncBuiltinESMExports()
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
    shims.clear()
    const shimAttempted = existsSync(`${shim}.blocked`)
    rmSync(directory, { recursive: true, force: true })
    if (firstAttempt) throw firstAttempt
    if (shimAttempted) throw new Error(blocked)
  }
}
