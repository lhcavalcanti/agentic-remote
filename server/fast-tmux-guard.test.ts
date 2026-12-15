import { execFileSync, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync, watch, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import { expect, it } from 'vitest'
import { createIsolatedFastWorker } from './fast-test-pool.js'
import { createFastTmuxSocketScope } from './fast-tmux-socket-scope.js'

const guardModule = new URL('./fast-tmux-guard.ts', import.meta.url)

function probeGuard(probe: string, reportAttempt = true, temp = tmpdir()): void {
  const fixture = mkdtempSync(path.resolve(temp, 'fast-tmux-guard-test-'))
  try {
    writeFileSync(path.join(fixture, 'tmux'), '#!/bin/sh\n: > "$0.executed"\n', { mode: 0o700 })
    mkdirSync(path.join(fixture, 'empty'))
    const program = `
      import assert from 'node:assert/strict'
      import { execFile, execFileSync, execSync, spawn, spawnSync } from 'node:child_process'
      import { once } from 'node:events'
      import fs, { existsSync, unlinkSync } from 'node:fs'
      import { syncBuiltinESMExports } from 'node:module'
      import { basename, delimiter, dirname, join } from 'node:path'
      import { promisify } from 'node:util'
      import { allowFastTmuxShim, installFastTmuxGuard } from ${JSON.stringify(guardModule.href)}
      const fixture = process.env.FAST_TMUX_PROBE_ROOT
      process.env.PATH = fixture
      const run = promisify(execFile)
      const denied = /fast project blocked an unmocked tmux command/
      const close = installFastTmuxGuard()
      let restored = false
      const checkAndRestore = () => { restored = true; close() }
      try {
        ${probe}
        assert.equal(existsSync(join(fixture, 'tmux.executed')), false)
        ${reportAttempt ? 'assert.throws(checkAndRestore, denied)' : ''}
      } finally {
        if (!restored) {
          try { close() } catch {}
        }
      }
    `
    const result = () => execFileSync(process.execPath, [
      '--experimental-strip-types', '--input-type=module', '-e', program,
    ], {
      env: { ...process.env, PATH: fixture, FAST_TMUX_PROBE_ROOT: fixture },
      stdio: 'pipe',
    })
    expect(result).not.toThrow()
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}

it.each([
  ['async PATH lookup', `await assert.rejects(async () => run('tmux', [], { env: { PATH: fixture } }), denied)`],
  ['synchronous absolute path', `assert.throws(() => spawnSync(join(fixture, 'tmux')), denied)`],
  ['shell with a replacement PATH', `assert.throws(() => execSync('tmux', { env: { PATH: fixture }, stdio: 'pipe' }), denied)`],
  ['shell with no tmux on its replacement PATH', `assert.throws(() => execSync('tmux', { env: { PATH: join(fixture, 'empty') }, stdio: 'pipe' }), denied)`],
])('blocks unmocked tmux via %s', (_label, probe) => {
  probeGuard(probe)
})

it('provides a guarded PATH when a child would otherwise choose its own default', () => {
  const defaultLookup = `
    const { spawnSync } = require('node:child_process')
    const result = spawnSync('tmux', [], {
      env: { ...process.env, PATH: process.env.PATH ?? process.argv[1] },
      stdio: 'inherit',
    })
    process.exitCode = result.status ?? 1
  `
  probeGuard(`
    const statSync = fs.statSync
    fs.statSync = (file, ...args) => {
      if (file === '/usr/bin/tmux' || file === '/bin/tmux') throw Object.assign(new Error('missing'), { code: 'ENOENT' })
      return statSync(file, ...args)
    }
    syncBuiltinESMExports()
    try {
      const { status, stderr } = spawnSync(process.execPath, ['-e', ${JSON.stringify(defaultLookup)}, fixture], {
        env: {}, encoding: 'utf8',
      })
      assert.equal(status, 126)
      assert.match(stderr, denied)
    } finally {
      fs.statSync = statSync
      syncBuiltinESMExports()
    }
  `)
})

it('reports a swallowed refusal even when the shell keeps only PATH', () => {
  probeGuard(`
    execSync("exec /usr/bin/env -i PATH=\\"$PATH\\" /bin/sh -c 'tmux 2>/dev/null || :'", { stdio: 'pipe' })
  `)
})

it('fails setup if a noexec TMPDIR would skip the refusal recorder', () => {
  probeGuard(`
    checkAndRestore()
    process.chdir(fixture)
    process.env.TMPDIR = '.'
    const accessSync = fs.accessSync
    let recorder
    fs.accessSync = (file, mode) => {
      if (typeof file === 'string' && basename(dirname(file)).startsWith('fast-tmux-guard-') &&
          basename(file) === 'tmux' && mode === fs.constants.X_OK) {
        recorder = file
        throw Object.assign(new Error('noexec'), { code: 'EACCES' })
      }
      accessSync(file, mode)
    }
    syncBuiltinESMExports()
    try {
      assert.throws(() => installFastTmuxGuard()(), /writable, executable TMPDIR/)
      assert.equal(existsSync(recorder), false)
    } finally {
      fs.accessSync = accessSync
      syncBuiltinESMExports()
    }
  `, false)
})

it('records refusals with a relative TMPDIR when the child changes directories', () => {
  const relativeTemp = path.relative(process.cwd(), tmpdir()) || '.'
  probeGuard(`
    checkAndRestore()
    process.chdir(fixture)
    process.env.TMPDIR = '.'
    const close = installFastTmuxGuard()
    try {
      execSync('tmux 2>/dev/null || :', { cwd: join(fixture, 'empty'), stdio: 'pipe' })
    } finally {
      assert.throws(close, denied)
    }
  `, false, relativeTemp)
})

it('fails closed if the recorder directory cannot be represented in PATH', () => {
  probeGuard(`
    checkAndRestore()
    process.env.TMPDIR = join(fixture, 'path' + delimiter + 'segment')
    fs.mkdirSync(process.env.TMPDIR)
    assert.throws(() => installFastTmuxGuard()(), /PATH delimiter/)
  `, false)
})

it.each([
  ['absolute executable', '"$1/tmux"'],
  ['PATH replaced inside the shell', 'PATH="$1"; tmux'],
])('does not execute an unapproved host binary via %s', (_label, command) => {
  const outside = mkdtempSync(path.join(process.env.AGENTIC_REMOTE_FAST_WORKER_DIR ?? tmpdir(), 'outside-'))
  try {
    const fakeHostTmux = path.join(outside, 'tmux')
    writeFileSync(fakeHostTmux, '#!/bin/sh\n: > "$0.executed"\n', { mode: 0o700 })
    const result = spawnSync('/bin/sh', ['-c', command, 'probe', outside], { encoding: 'utf8' })
    expect(result.status).toBe(126)
    expect(existsSync(`${fakeHostTmux}.executed`)).toBe(false)
  } finally {
    rmSync(outside, { recursive: true, force: true })
  }
})

it('keeps blocking Node callbacks after the suite has checked its receipts', () => {
  probeGuard(`
    checkAndRestore()
    const check = installFastTmuxGuard({ directory: join(fixture, 'worker') })
    check()
    await new Promise(resolve => setImmediate(resolve))
    assert.throws(() => spawnSync(join(fixture, 'tmux')), denied)
    assert.throws(check, denied)
  `, false)
})

it('retains a refusal that a shell swallows after the suite checks its receipts', () => {
  probeGuard(`
    checkAndRestore()
    const check = installFastTmuxGuard({ directory: join(fixture, 'worker') })
    const shell = spawn('/bin/sh', ['-c', 'read -r go; tmux 2>/dev/null || :'], { stdio: ['pipe', 'ignore', 'pipe'] })
    const stopped = once(shell, 'close')
    check()
    shell.stdin.end('go\\n')
    const [status] = await stopped
    assert.equal(status, 0)
    assert.throws(check, denied)
  `, false)
})

it('reports a swallowed refusal from a shell that outlives its worker', async () => {
  const fixture = mkdtempSync(path.resolve(tmpdir(), 'fast-tmux-worker-test-'))
  const entrypoint = path.join(fixture, 'worker.mjs')
  const release = path.join(fixture, 'release')
  const socketRoot = path.join(fixture, 'sockets')
  mkdirSync(socketRoot)
  const oldSocket = path.join(fixture, 'not-a-live-socket')
  const errors: Error[] = []
  const output = new PassThrough().resume()
  writeFileSync(entrypoint, `
    import assert from 'node:assert/strict'
    import { spawn } from 'node:child_process'
    import { once } from 'node:events'
    import { installFastTmuxGuard } from ${JSON.stringify(guardModule.href)}
    assert.equal(process.env.TMUX, undefined)
    assert.equal(process.env.TMUX_PANE, undefined)
    assert.equal(process.env.TMUX_TMPDIR, ${JSON.stringify(socketRoot)})
    const check = installFastTmuxGuard({ directory: process.env.AGENTIC_REMOTE_FAST_WORKER_DIR, lifetimeFd: 4 })
    const shell = spawn('/bin/sh', [
      '-c', 'while [ ! -e "$1" ]; do sleep 0.02; done; tmux 2>/dev/null || :', 'probe',
      ${JSON.stringify(release)},
    ], { stdio: 'ignore' })
    await once(shell, 'spawn')
    check()
    process.on('message', () => {})
    process.send('ready')
  `)
  const worker = createIsolatedFastWorker({
    entrypoint, root: process.cwd(), socketRoot, execArgv: ['--experimental-strip-types'],
    env: { ...process.env, TMUX: oldSocket, TMUX_PANE: '%9', TMUX_TMPDIR: oldSocket },
    stdout: output, stderr: output, report: (error) => { errors.push(error) },
  })
  let stopping: Promise<void> | undefined
  try {
    const ready = new Promise<void>((resolve, reject) => {
      worker.on('message', () => resolve())
      worker.on('error', reject)
      worker.on('exit', () => reject(new Error('Probe worker exited before ready')))
    })
    await Promise.all([worker.start(), ready])
    const exited = new Promise<void>((resolve) => worker.on('exit', () => resolve()))
    stopping = worker.stop()
    await exited
    writeFileSync(release, '')
    await stopping
    expect(errors).toEqual([expect.objectContaining({ message: expect.stringMatching(/blocked an unmocked tmux command/) })])
  } finally {
    writeFileSync(release, '')
    await (stopping ?? worker.stop()).catch(() => undefined)
    rmSync(fixture, { recursive: true, force: true })
  }
})

it('fails the socket audit even when the unexpected socket is gone by shutdown', async () => {
  const scope = createFastTmuxSocketScope(process.env.AGENTIC_REMOTE_FAST_SHORT_TMP ?? '/tmp')
  const socket = path.join(scope.directory, 'unexpected')
  const changes = watch(scope.directory)
  const server = createServer()
  try {
    const changed = once(changes, 'change')
    const listening = once(server, 'listening')
    server.listen(socket)
    await Promise.all([changed, listening])
    const closed = once(server, 'close')
    server.close()
    await closed
    expect(existsSync(socket)).toBe(false)
    expect(scope.finish).toThrow(/scratch socket namespace/)
  } finally {
    changes.close()
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()))
    rmSync(scope.directory, { recursive: true, force: true })
  }
})

it('runs an explicitly allowed fake from a directory with spaces in a sync shell launch', () => {
  probeGuard(`
    const fakeDirectory = join(fixture, 'with spaces')
    fs.mkdirSync(fakeDirectory)
    const fake = join(fakeDirectory, 'tmux')
    fs.copyFileSync(join(fixture, 'tmux'), fake)
    allowFastTmuxShim(fake)
    process.env.PATH = fakeDirectory + delimiter + process.env.PATH
    execFileSync('tmux', [], { shell: true, stdio: 'pipe' })
    assert.equal(existsSync(fake + '.executed'), true)
  `, false)
})

it.each(['ordinary', 'with a retired fake'])('keeps tmux blocked in a shell that outlives teardown (%s)', (kind) => {
  const withFake = kind === 'with a retired fake'
  probeGuard(`
    const fake = join(fixture, 'empty', 'tmux')
    ${withFake ? `
      fs.copyFileSync(join(fixture, 'tmux'), fake)
      allowFastTmuxShim(fake)
      process.env.PATH = join(fixture, 'empty') + ':' + process.env.PATH
    ` : ''}
    const shell = spawn('/bin/sh', ['-c', 'read -r go; tmux'], { stdio: ['pipe', 'ignore', 'pipe'] })
    const stopped = once(shell, 'close')
    let stderr = ''
    shell.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk })
    ${withFake ? 'unlinkSync(fake)' : ''}
    checkAndRestore()
    shell.stdin.end('go\\n')
    const [status] = await stopped
    assert.equal(status, 126)
    assert.match(stderr, denied)
  `, false)
})
