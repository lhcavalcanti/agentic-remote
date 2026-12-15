import { execFile, execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, expect, it, vi } from 'vitest'
import { createFastTmuxGuard, scopeVariable } from './fast-tmux-guard.js'

const roots: string[] = []

function fixture(env?: NodeJS.ProcessEnv, platform?: NodeJS.Platform) {
  const guard = createFastTmuxGuard(env, platform)
  roots.push(guard.root)
  return guard
}

afterEach(() => {
  vi.unstubAllEnvs()
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

it('starts actual fast workers without an inherited tmux route', () => {
  expect(process.env.TMUX).toBeUndefined()
  expect(process.env.TMUX_PANE).toBeUndefined()
  expect(process.env.AGENTIC_REMOTE_TEST_TMUX_SCOPE).toBeTruthy()
  expect(process.env.TMUX_TMPDIR).toBe(process.env.AGENTIC_REMOTE_TEST_TMUX_SCOPE)
})

it('keeps the socket namespace for async and sync children given a partial env', async () => {
  const args = ['-e', 'console.log(JSON.stringify([process.env.TMUX_TMPDIR,process.env.AGENTIC_REMOTE_TEST_TMUX_SCOPE,process.env.PATH]))']
  const options = { env: { TERM: 'dumb' }, encoding: 'utf8' } as const
  const outputs = [
    execFileSync(process.execPath, args, options),
    (await promisify(execFile)(process.execPath, args, options)).stdout,
  ]
  for (const output of outputs) {
    expect(JSON.parse(output)).toEqual([
      process.env.TMUX_TMPDIR, process.env.AGENTIC_REMOTE_TEST_TMUX_SCOPE, process.env.PATH,
    ])
  }
})

it('guards replacement PATHs without blocking registered fixture mocks', async () => {
  const guard = fixture()
  const hostBin = path.join(guard.root, 'synthetic-host-bin')
  const mockBin = path.join(guard.root, 'fixture-bin')
  for (const [directory, message] of [[hostBin, 'unapproved'], [mockBin, 'fixture']]) {
    mkdirSync(directory)
    writeFileSync(path.join(directory, 'tmux'), `#!/bin/sh\nprintf '%s\\n' '${message}'\n`, { mode: 0o700 })
  }
  const module = new URL('./fast-tmux-guard.ts', import.meta.url).href
  const probe = `
    import assert from 'node:assert/strict'
    import { execFile, execFileSync, execSync } from 'node:child_process'
    import { promisify } from 'node:util'
    import { allowFastTmuxMock, installFastTmuxWorker } from ${JSON.stringify(module)}
    const reportRefusal = installFastTmuxWorker()
    const options = { env: { PATH: ${JSON.stringify(hostBin)} }, encoding: 'utf8', stdio: 'pipe' }
    assert.throws(() => execFileSync('tmux', ['-V'], options), { status: 126 })
    await assert.rejects(promisify(execFile)('tmux', ['-V'], options), { code: 126 })
    allowFastTmuxMock(${JSON.stringify(path.join(mockBin, 'tmux'))})
    options.env.PATH = ${JSON.stringify(`${mockBin}${path.delimiter}${hostBin}`)}
    assert.equal(execFileSync('tmux', ['-V'], options).trim(), 'fixture')
    assert.throws(reportRefusal, /blocked an unmocked tmux command/)
    const shell = execSync('tmux -V 2>/dev/null || :', {
      ...options, cwd: ${JSON.stringify(guard.root)}, env: { PATH: 'synthetic-host-bin' },
    })
    assert.equal(shell, '')
    assert.throws(reportRefusal, /blocked an unmocked tmux command/)
    const changedDirectory = execSync('cd .. && tmux -V 2>/dev/null || :', {
      ...options, cwd: ${JSON.stringify(mockBin)}, env: { PATH: 'synthetic-host-bin' },
    })
    assert.equal(changedDirectory, '')
    assert.throws(reportRefusal, /blocked an unmocked tmux command/)
    execSync('unset AGENTIC_REMOTE_TEST_TMUX_RECEIPT; tmux -V 2>/dev/null || :', {
      ...options, env: { PATH: ${JSON.stringify(hostBin)} },
    })
    assert.throws(reportRefusal, /blocked an unmocked tmux command/)
    reportRefusal()
  `
  execFileSync(process.execPath, ['--import', import.meta.resolve('tsx'), '--input-type=module', '-e', probe], {
    env: guard.env, stdio: 'pipe',
  })
  await guard.finish()
})

it('does not attribute an untagged refusal to a different worker', async () => {
  const guard = fixture()
  const module = new URL('./fast-tmux-guard.ts', import.meta.url).href
  const runWorker = (body: string) => execFileSync(process.execPath, [
    '--import', import.meta.resolve('tsx'), '--input-type=module', '-e', `
      import { execSync } from 'node:child_process'
      import { installFastTmuxWorker } from ${JSON.stringify(module)}
      const reportRefusal = installFastTmuxWorker()
      ${body}
    `,
  ], { env: guard.env, stdio: 'pipe' })

  runWorker("execSync('unset AGENTIC_REMOTE_TEST_TMUX_RECEIPT; tmux -V 2>/dev/null || :')")
  runWorker('reportRefusal()')
  await expect(guard.finish()).rejects.toThrow(/blocked an unmocked tmux command/)
})

it('gives a worker its own short socket namespace instead of the inherited tmux route', async () => {
  const guard = fixture({
    ...process.env, TMUX: '/synthetic/live/socket,123,0', TMUX_PANE: '%9', TMUX_TMPDIR: '/synthetic/live',
  })
  const childEnv = execFileSync(process.execPath, [
    '-e', 'console.log(JSON.stringify([process.env.TMUX,process.env.TMUX_PANE,process.env.TMUX_TMPDIR]))',
  ], { env: guard.env, encoding: 'utf8' })
  expect(JSON.parse(childEnv)).toEqual([null, null, guard.socketRoot])
  expect(Buffer.byteLength(path.join(guard.socketRoot, `tmux-${process.getuid!()}`, 'default'))).toBeLessThan(108)
  await guard.finish()
  expect(existsSync(guard.root)).toBe(false)
})

it('reports a swallowed PATH shim refusal', async () => {
  const guard = fixture()
  execFileSync('/bin/sh', ['-c', 'tmux 2>/dev/null || :'], { env: guard.env })
  await expect(guard.finish()).rejects.toThrow(/blocked an unmocked tmux command/i)
})

it('reports a synthetic socket created and removed between checks', async () => {
  const guard = fixture()
  const socket = path.join(guard.socketRoot, 'synthetic')
  execFileSync(process.execPath, [
    '-e', "const s = require('node:net').createServer();s.listen(process.argv[1],()=>s.close())", socket,
  ], { env: guard.env })
  expect(existsSync(socket)).toBe(false)
  await expect(guard.finish()).rejects.toThrow(/scratch socket namespace was used/i)
})

it.skipIf(process.platform !== 'linux')('reports a surviving server positively tagged by the test environment', async () => {
  const guard = fixture()
  const server = spawn(process.execPath, [
    '-e', "process.title = 'tmux: server'; process.send('ready'); setInterval(() => {}, 1000)",
  ], { env: guard.env, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] })
  const closed = once(server, 'close')
  try {
    await once(server, 'message')
    await expect(guard.finish()).rejects.toThrow(`surviving tmux process ${server.pid}`)
  } finally {
    server.kill()
    await closed
  }
})

it.skipIf(process.platform !== 'linux')('keeps the recorder for a surviving ordinary subprocess', async () => {
  const guard = fixture()
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {
    env: guard.env, detached: true, stdio: 'ignore',
  })
  const closed = once(child, 'close')
  try {
    await once(child, 'spawn')
    await expect(guard.finish()).rejects.toThrow(`surviving fast-test process ${child.pid}`)
    expect(existsSync(guard.root)).toBe(true)
  } finally {
    child.kill()
    await closed
  }
})

it('keeps the recorder for a tagged ordinary subprocess on the portable ps path', async () => {
  const guard = fixture({}, 'darwin')
  const bin = path.join(guard.root, 'test-bin')
  mkdirSync(bin)
  writeFileSync(path.join(bin, 'ps'), `#!/bin/sh
if [ "$1" = "-ax" ]; then
  printf '%s\\n' '4242 ${process.getuid!()} S 00:00 node' '4243 ${process.getuid!()} S 02-00:00:00 node'
elif [ "$3" = 4242 ]; then
  printf 'node ${scopeVariable}=%s\\n' "$SYNTHETIC_GUARD_ROOT"
else
  exit 99
fi
`, { mode: 0o700 })
  vi.stubEnv('PATH', bin)
  vi.stubEnv('SYNTHETIC_GUARD_ROOT', guard.socketRoot)
  await expect(guard.finish()).rejects.toThrow('surviving fast-test process 4242')
  expect(existsSync(guard.root)).toBe(true)
})
