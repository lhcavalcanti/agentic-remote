import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { allowFastTmuxShim } from './fast-tmux-guard.js'

const helpers = new URL('./tmux-test-helpers.ts', import.meta.url).href
const watchdog = fileURLToPath(new URL('./tmux-fixture-watchdog.ts', import.meta.url))
const retirementFailure = 'abandoned-retirement-failed'
const fixtureChildren: Array<Promise<{ code: number | null; signal: NodeJS.Signals | null }>> = []
let scratch = ''
let log: string
let bin: string

beforeEach(async () => {
  scratch = await mkdtemp(path.join(process.env.AGENTIC_REMOTE_FAST_SHORT_TMP ?? '/tmp', 'agentic-fake-tmux-'))
  log = path.join(scratch, 'commands.jsonl')
  bin = path.join(scratch, 'bin')
  await mkdir(bin)
  const shim = path.join(bin, 'tmux')
  await writeFile(shim, `#!${process.execPath}
const { appendFileSync, writeFileSync } = require('node:fs')
const path = require('node:path')
const args = process.argv.slice(2)
const root = process.env.TMUX_TMPDIR
appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, root }) + '\\n')
const socket = root ? path.join(root, 'tmux-' + process.getuid(), 'default') : ''
const pid = process.env.FAKE_PID
if (args.includes('start-server') && process.env.FAKE_START !== '0') {
  writeFileSync(socket, '')
  console.log(pid + ' 3.6\\t' + socket + '\\noff')
} else if (args.includes('display-message') && process.env.FAKE_START !== '0') {
  const format = args.at(-1)
  const foreign = root + '-other/tmux-' + process.getuid() + '/default'
  if (args.includes('list-panes')) console.log(pid + '\\t' + foreign + '\\n401')
  else if (format.includes('socket_path')) console.log(pid + '\\t' + (process.env.FAKE_START === 'foreign' ? foreign : socket))
  else console.log(pid)
} else if (args.includes('if-shell') && process.env.FAKE_START === 'replacement') {
  const otherwise = args.at(-1)
  if (otherwise.startsWith('display-message -p ')) console.log(otherwise.slice('display-message -p '.length))
} else {
  console.error('fake tmux refused command at ' + socket)
  process.exitCode = 1
}
`, { mode: 0o700 })
  allowFastTmuxShim(shim)
})

afterEach(async () => {
  const root = scratch
  scratch = ''
  await Promise.all(fixtureChildren.splice(0))
  if (root) await rm(root, { recursive: true, force: true, maxRetries: 4, retryDelay: 25 })
})

interface TmuxCall {
  args: string[]
  root: string
}

async function fixtureScript(body: string, temp = scratch, start = '0') {
  // The child can resolve only the fake executable. No system PATH or socket
  // environment is inherited, even when running from a managed tmux pane.
  // The detached watchdog inherits fd 3 so 'close' waits for it as well.
  const child = spawn(process.execPath, [
    '--import', import.meta.resolve('tsx'), '--input-type=module', '--eval', `
    const childProcess = (await import('node:child_process')).default
    const { syncBuiltinESMExports } = await import('node:module')
    const spawn = childProcess.spawn
    childProcess.spawn = (file, args, options) => {
      if (file === process.execPath && args?.[2] === ${JSON.stringify(watchdog)}) {
        return spawn(file, args, {
          ...options,
          env: { ...options.env, FAKE_LOG: ${JSON.stringify(path.join(scratch, 'watchdog.jsonl'))} },
          stdio: ['pipe', 'ignore', 'ignore', 3],
        })
      }
      return spawn(file, args, options)
    }
    syncBuiltinESMExports()
    const { readFile, unlink, writeFile } = await import('node:fs/promises')
    const { isolatedTmuxEnv, createIsolatedTmuxRoot, stopIsolatedTmuxServer, retireAbandonedTmuxRoot, tmuxFixtureOwnerFile } = await import(${JSON.stringify(helpers)})
    process.env.FAKE_PID = String(process.pid)
    const attempt = async (fn) => {
      try { await fn(); return null }
      catch (error) { return error.message }
    }
    ${body}
    process.exit(0)
  `], {
    env: { PATH: bin, TMPDIR: temp, FAKE_LOG: log, FAKE_START: start, TSX_DISABLE_CACHE: '1' },
    stdio: ['ignore', 'pipe', 'pipe', 'pipe'],
    timeout: 10_000,
  })
  const closed = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    child.once('close', (code, signal) => resolve({ code, signal }))
  })
  fixtureChildren.push(closed)
  let spawnError: Error | undefined
  let stdout = ''
  let stderr = ''
  child.once('error', (error) => { spawnError = error })
  child.stdout?.setEncoding('utf8').on('data', (chunk) => { stdout += chunk })
  child.stderr?.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })
  const { code, signal } = await closed
  if (spawnError) throw spawnError
  if (code !== 0) throw new Error(`Fixture exited with ${signal ?? code}: ${stderr.trim()}`)
  const calls: TmuxCall[] = await readFile(log, 'utf8').then((text) => text.trim().split('\n').map((line) => JSON.parse(line)), (error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  return { errors: JSON.parse(stdout), calls }
}

describe.skipIf(process.platform !== 'linux')('fixture root guard with a fake tmux on PATH', () => {
  it('rejects empty, relative, and unknown roots without starting a tmux client', async () => {
    const { errors, calls } = await fixtureScript(`
      const failures = []
      for (const root of ['', 'relative', ${JSON.stringify(scratch)}]) {
        failures.push(await attempt(() => isolatedTmuxEnv(root)))
        failures.push(await attempt(() => stopIsolatedTmuxServer(root)))
        failures.push(await attempt(() => retireAbandonedTmuxRoot(root, 'not-its-owner')))
      }
      console.log(JSON.stringify(failures))
    `)
    expect(calls).toEqual([])
    expect(errors).toEqual(Array(9).fill(expect.stringMatching(/fixture root/i)))
  })

  it.each(['a'.repeat(100), '\u00e9'.repeat(24)])('rejects an overlong socket without running tmux (%s)', async (segment) => {
    const temp = path.join(scratch, segment)
    await mkdir(temp)
    const { errors, calls } = await fixtureScript(`
      let root = ''
      const setup = await attempt(async () => { root = await createIsolatedTmuxRoot() })
      const teardown = await attempt(() => stopIsolatedTmuxServer(root))
      console.log(JSON.stringify([setup, teardown]))
    `, temp)
    expect(calls).toEqual([])
    expect(errors).toEqual([expect.stringMatching(/tmux socket path.*too long/i), expect.stringMatching(/fixture root/i)])
    expect(await readdir(temp)).toEqual([])
  })

  it('does not send kill-server when tmux reports a socket outside its fixture root', async () => {
    const result = await fixtureScript(`
      const root = await createIsolatedTmuxRoot()
      console.log(JSON.stringify(await attempt(() => stopIsolatedTmuxServer(root))))
    `, scratch, 'foreign')
    expect(result.calls.some(({ args }) => args.includes('kill-server'))).toBe(false)
    expect(result.calls[0].args.slice(0, 2)).toEqual([
      '-S', path.join(result.calls[0].root, `tmux-${process.getuid!()}`, 'default'),
    ])
    expect(result.errors).toMatch(/socket.*outside|unexpected.*socket/i)
  })

  it('refuses watchdog cleanup if the socket changes when listing panes', async () => {
    const { calls, errors } = await fixtureScript(`
      const root = await createIsolatedTmuxRoot()
      const token = await readFile(root + '/' + tmuxFixtureOwnerFile, 'utf8')
      const signalled = []
      process.kill = (...args) => { signalled.push(args); return true }
      const error = await attempt(() => retireAbandonedTmuxRoot(root, token))
      await unlink(root + '/${retirementFailure}')
      console.log(JSON.stringify({ error, signalled }))
    `, scratch, 'watchdog')
    expect(calls.some(({ args }) => args.includes('list-panes'))).toBe(true)
    expect(calls.some(({ args }) => args.includes('kill-server'))).toBe(false)
    expect(errors).toEqual({ error: expect.stringMatching(/unexpected.*socket/i), signalled: [] })
    expect(await readFile(path.join(calls[0].root, retirementFailure), 'utf8'))
      .toMatch(/exited before teardown|unexpected.*socket/i)
  })

  it('surfaces a shutdown guard miss instead of treating it as successful shutdown', async () => {
    const { errors } = await fixtureScript(`
      const root = await createIsolatedTmuxRoot()
      console.log(JSON.stringify(await attempt(() => stopIsolatedTmuxServer(root))))
    `, scratch, 'replacement')
    expect(errors).toMatch(/identity changed before shutdown/i)
  })

  it('rejects a root taken over during the unreported watchdog startup wait', async () => {
    const { calls, errors } = await fixtureScript(`
      const root = await createIsolatedTmuxRoot()
      const marker = root + '/' + tmuxFixtureOwnerFile
      const token = await readFile(marker, 'utf8')
      const retirement = attempt(() => retireAbandonedTmuxRoot(root, token))
      await new Promise(resolve => setTimeout(resolve, 100))
      await writeFile(marker, 'replacement-owner')
      console.log(JSON.stringify(await retirement))
    `, scratch, 'watchdog')
    expect(calls.map(({ args }) => args.includes('start-server'))).toEqual([true])
    expect(errors).toMatch(/unknown tmux fixture root/i)
  })
})
