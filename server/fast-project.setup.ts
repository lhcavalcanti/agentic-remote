import childProcess from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { scopeVariable } from './fast-tmux-guard.js'

delete process.env.TMUX
delete process.env.TMUX_PANE

// An explicit partial env replaces the parent's env. Keep the scope as a
// default without changing fixture-specific PATH or socket overrides.
const defaults = {
  PATH: process.env.PATH,
  TMUX_TMPDIR: process.env.TMUX_TMPDIR,
  [scopeVariable]: process.env[scopeVariable],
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
  return spawn.call(this, options)
}

function scopedOptions<O extends childProcess.CommonOptions>(options?: O) {
  const env = { ...options?.env ?? process.env }
  for (const [name, value] of Object.entries(defaults)) env[name] ??= value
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
