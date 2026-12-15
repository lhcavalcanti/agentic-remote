import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { findActiveCopilotProcesses, findActiveCopilotSessions, stopActiveCopilotSession } from './active-sessions.js'
import { allowFastTmuxMock } from './fast-tmux-guard.js'
import { parseProcessStat } from './host-telemetry/process-proc.js'
import { SessionPaneRoots } from './host-telemetry/session-pane-roots.js'
import { TmuxTerminalSessionController } from './terminal-session.js'
import { launchTmuxSocket, tmuxSockets, tmuxTarget } from './tmux-socket-routing.js'

const roots: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function fakeTmux() {
  const root = await mkdtemp(path.resolve(tmpdir(), 'ar-socket-mock-'))
  roots.push(root)
  const log = path.join(root, 'commands.jsonl')
  const binary = path.join(root, 'tmux')
  await writeFile(binary, `#!${process.execPath}
const { appendFileSync } = require('node:fs')
const args = process.argv.slice(2)
appendFileSync(process.env.FAKE_TMUX_LOG, JSON.stringify({
  args, tmux: process.env.TMUX ?? null, pane: process.env.TMUX_PANE ?? null,
}) + '\\n')
const socket = args[0] === '-L' || args[0] === '-S' ? args.shift() && args.shift() : 'default'
if (args[0] === 'list-sessions') {
  if (process.env.FAKE_PREFLIGHT_ERROR) {
    console.error('fixture socket is unreadable')
    process.exit(1)
  }
  console.log(process.env.FAKE_PROBE_ONLY ? 'agentic-remote-canary-abcd1234\\t0\\t1' : 'agentic-remote\\t0\\t1')
}
else if (args[0] === 'list-panes') {
  if (socket === process.env.FAKE_UNREADABLE_SOCKET) {
    console.error('fixture socket is unreadable')
    process.exit(1)
  }
  const pid = socket === 'managed-test' ? process.env.FAKE_MANAGED_PID || process.ppid
    : socket === (process.env.FAKE_LEGACY_SOCKET || 'default') ? process.env.FAKE_LEGACY_PID || 99999999 : 99999999
  const format = args.at(-1)
  console.log(format === '#{pane_pid}' ? pid
    : format === '#{pane_id}\\t#{pane_pid}' ? '%0\\t' + pid : pid + '\\t%0')
}
else if (args[0] === 'capture-pane') console.log(socket)
else if (args[0] === 'send-keys') console.log('sent')
else { process.stderr.write('end of fake launch\\n'); process.exitCode = 1 }
`)
  await chmod(binary, 0o700)
  allowFastTmuxMock(binary)
  vi.stubEnv('PATH', root)
  vi.stubEnv('TMUX_TMPDIR', root)
  vi.stubEnv('FAKE_TMUX_LOG', log)
  vi.stubEnv('TMUX', '/unrelated/tmux,123,0')
  vi.stubEnv('TMUX_PANE', '%9')
  return async () => (await readFile(log, 'utf8')).trim().split('\n').map((line) => JSON.parse(line)) as {
    args: string[]; tmux: string | null; pane: string | null
  }[]
}

it.each([
  [undefined, undefined, ['-S', '/unrelated/link/../tmux']],
  ['managed-test', undefined, ['-L', 'managed-test']],
  ['managed-test', '1', ['-S', '/unrelated/link/../tmux']],
] as const)('routes new windows and startup probes with socket %s and pause %s', async (configured, pause, prefix) => {
  const calls = await fakeTmux()
  vi.stubEnv('TMUX', '/unrelated/link/../tmux,123,0')
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', configured)
  vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', pause)
  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  const id = randomUUID()
  await expect(controller.create(id, '/work', 'Sample')).rejects.toThrow('end of fake launch')
  await expect(controller.probeStartup(id, '/work')).rejects.toThrow('end of fake launch')
  const entries = await calls()
  for (const { args, tmux, pane } of entries) {
    expect(args.slice(0, prefix.length)).toEqual(prefix)
    expect(tmux).toBeNull()
    expect(pane).toBeNull()
  }
  for (const command of ['new-window', 'new-session']) {
    const launch = entries.find(({ args }) => args[prefix.length] === command)!
    const envAt = launch.args.indexOf('/usr/bin/env')
    expect(envAt).toBeGreaterThan(0)
    expect(launch.args.slice(envAt, envAt + 5)).toEqual(['/usr/bin/env', '-u', 'TMUX', '-u', 'TMUX_PANE'])
  }
})

it.each(['/fixture/legacy', 'relative/legacy'])('honors native TMUX path syntax: %s', async (socket) => {
  const calls = await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', undefined)
  vi.stubEnv('TMUX', socket)
  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  await expect(controller.create(randomUUID(), '/work', 'Sample')).rejects.toThrow('end of fake launch')
  expect((await calls())[0].args.slice(0, 3)).toEqual(['-S', socket, 'list-sessions'])
})

it.skipIf(process.platform !== 'linux')('deduplicates only verified socket aliases and gives paused launches the discovery key', async () => {
  await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', '1')
  const root = roots.at(-1)!
  const directory = `tmux-${process.getuid!()}`
  const legacy = path.join(root, directory, 'default')
  const physical = path.join(root, 'physical')
  const effectiveDefault = path.join(physical, directory, 'default')
  await mkdir(path.join(physical, 'child'), { recursive: true })
  await symlink(path.join(physical, 'child'), path.join(root, 'link'))
  for (const socket of [legacy, effectiveDefault]) {
    await mkdir(path.dirname(socket), { mode: 0o700, recursive: true })
    await writeFile(socket, '')
  }
  vi.stubEnv('TMUX_TMPDIR', `${root}/link/..`)
  vi.stubEnv('TMUX', `${legacy},123,0`)
  const inheritedLaunch = await launchTmuxSocket()
  expect(inheritedLaunch).toBeDefined()
  expect(await tmuxSockets()).toContain(inheritedLaunch)

  vi.stubEnv('TMUX', `${root}/link/../${directory}/default,123,0`)
  const defaultLaunch = await launchTmuxSocket()
  expect(defaultLaunch).toBeUndefined()
  expect(await tmuxSockets()).toHaveLength(2)
})

it.skipIf(process.platform !== 'linux')('retains the explicit inherited route when tmux would reject its label directory', async () => {
  const calls = await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', '1')
  const root = roots.at(-1)!
  const actual = path.join(root, 'actual')
  await mkdir(actual, { mode: 0o700 })
  await symlink(actual, path.join(root, `tmux-${process.getuid!()}`))
  const socket = path.join(actual, 'default')
  await writeFile(socket, '')
  vi.stubEnv('TMUX', socket)
  expect(await tmuxSockets()).toHaveLength(3)

  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  await expect(controller.create(randomUUID(), '/work', 'Sample')).rejects.toThrow('end of fake launch')
  expect((await calls())[0].args.slice(0, 3)).toEqual(['-S', socket, 'list-sessions'])
})

it('never joins a disposable probe when opening the first managed user window', async () => {
  const calls = await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  vi.stubEnv('FAKE_PROBE_ONLY', '1')
  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  await expect(controller.create(randomUUID(), '/work', 'Sample')).rejects.toThrow('end of fake launch')
  const launches = (await calls()).map(({ args }) => args).filter((args) => /^new-/.test(args[2]))
  expect(launches).toHaveLength(1)
  expect(launches[0]).toEqual(expect.arrayContaining(['new-session', '-s', 'agentic-remote']))
})

it.each([false, true])('honors the captured move socket and reports launch only after preflight (error: %s)', async (preflightError) => {
  const calls = await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  const onLaunchAttempt = vi.fn()
  const options = { socket: await launchTmuxSocket(), onLaunchAttempt }
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', undefined)
  vi.stubEnv('FAKE_PREFLIGHT_ERROR', preflightError ? '1' : undefined)
  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  await expect(controller.create(randomUUID(), '/work', 'Sample', false, undefined, options))
    .rejects.toThrow(preflightError ? 'fixture socket is unreadable' : 'end of fake launch')
  expect((await calls()).map(({ args }) => args.slice(0, 3))).toEqual([
    ['-L', 'managed-test', 'list-sessions'],
    ...(preflightError ? [] : [['-L', 'managed-test', 'new-window']]),
  ])
  expect(onLaunchAttempt).toHaveBeenCalledTimes(preflightError ? 0 : 1)
})

it.skipIf(process.platform !== 'linux').each(['default', '/fixture/legacy', '/fixture/link/../legacy'])(
  'discovers both cohorts with legacy socket %s and stops only the requested session', async (legacySocket) => {
  await fakeTmux()
  vi.stubEnv('TMUX', legacySocket === 'default' ? '' : `${legacySocket},123,0`)
  vi.stubEnv('FAKE_LEGACY_SOCKET', legacySocket)
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  const root = roots.at(-1)!
  const script = path.join(root, 'copilot-fixture.cjs')
  await writeFile(script, 'setInterval(() => {}, 1000)\n')
  await writeFile(path.join(root, 'ps'), '#!/bin/sh\nprintf "%s\\n" "$FAKE_PS_ROWS"\n', { mode: 0o700 })
  vi.stubEnv('COPILOT_HOME', root)
  const fixtures = ['LEGACY', 'MANAGED'].map((socket) => {
    const id = randomUUID()
    const child = spawn(process.execPath, [script, '--session-id', id], { stdio: 'ignore' })
    return { socket, id, child, exited: once(child, 'exit'), spawned: once(child, 'spawn') }
  })
  try {
    await Promise.all(fixtures.map(({ spawned }) => spawned))
    for (const { socket, child } of fixtures) vi.stubEnv(`FAKE_${socket}_PID`, String(child.pid))
    vi.stubEnv('FAKE_PS_ROWS', fixtures.map(({ child, id }) =>
      `${child.pid} ${process.pid} ${process.execPath} ${script} --session-id ${id}`).join('\n'))
    const [legacy, managed] = fixtures
    expect((await findActiveCopilotProcesses()).map(({ sessionId }) => sessionId)).toEqual([legacy.id, managed.id])
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', undefined)
    await expect(new TmuxTerminalSessionController().capture(legacy.id)).resolves.toContain(legacySocket)
    vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
    vi.stubEnv('FAKE_UNREADABLE_SOCKET', legacySocket)
    const partial = await findActiveCopilotSessions()
    expect(partial.map(({ id }) => id)).toEqual([managed.id])
    expect(partial.socketFailure?.cause).toBeInstanceOf(Error)
    const restarted = new TmuxTerminalSessionController()
    await expect(restarted.capture(managed.id)).resolves.toContain('managed-test')
    await expect(restarted.has(legacy.id)).rejects.toThrow('fixture socket is unreadable')
    await expect(stopActiveCopilotSession(managed.id)).rejects.toThrow('fixture socket is unreadable')
    await stopActiveCopilotSession(managed.id, { socket: 'managed-test' })
    await managed.exited
    vi.stubEnv('FAKE_UNREADABLE_SOCKET', undefined)
    expect((await findActiveCopilotProcesses()).map(({ sessionId }) => sessionId)).toEqual([legacy.id])
    if (legacySocket !== 'default') {
      // Stage 1 must behave like the old runtime: the unrelated default
      // socket must not prevent discovery or Stop on the inherited socket.
      vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', undefined)
      vi.stubEnv('FAKE_UNREADABLE_SOCKET', 'default')
      expect((await findActiveCopilotProcesses()).map(({ sessionId }) => sessionId)).toEqual([legacy.id])
      await stopActiveCopilotSession(legacy.id)
      await legacy.exited
      await expect(findActiveCopilotProcesses()).resolves.toEqual([])
    }
  } finally {
    for (const { child } of fixtures) {
      if (child.exitCode === null && child.signalCode === null) child.kill()
    }
    await Promise.all(fixtures.map(({ exited }) => exited))
  }
})

it('addresses the dedicated pane when the default server also has pane %0', async () => {
  const calls = await fakeTmux()
  vi.stubEnv('TMUX', '')
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', '1')
  const legacy = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
  const exited = once(legacy, 'exit')
  try {
    await once(legacy, 'spawn')
    vi.stubEnv('FAKE_LEGACY_PID', String(legacy.pid))
    const managedId = randomUUID()
    const legacyId = randomUUID()
    const controller = new TmuxTerminalSessionController()
    Object.assign(controller, {
      activeProcesses: async () => [
        { pid: process.pid, sessionId: managedId, source: 'argument' },
        { pid: legacy.pid, sessionId: legacyId, source: 'argument' },
      ],
    })

    expect(await controller.capture(managedId)).toContain('managed-test')
    expect(await controller.capture(legacyId)).toContain('default')
    expect(await controller.dismissUserInput(managedId)).toBe(true)
    expect(await controller.dismissUserInput(legacyId)).toBe(true)
    expect((await calls()).filter(({ args }) => args.includes('send-keys')).map(({ args }) => args)).toEqual([
      ['-L', 'managed-test', 'send-keys', '-t', '%0', 'Escape'],
      ['send-keys', '-t', '%0', 'Escape'],
    ])
  } finally {
    legacy.kill()
    await exited
  }
})

it.skipIf(process.platform !== 'linux').each([undefined, '/fixture/tab\tsocket', '/fixture/line\nsocket'])(
  'retains verified attribution when another socket is unreadable (inherited %j)', async (inherited) => {
  await fakeTmux()
  vi.stubEnv('TMUX', inherited ?? '')
  vi.stubEnv('FAKE_LEGACY_SOCKET', inherited)
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', 'managed-test')
  const legacy = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
  const exited = once(legacy, 'exit')
  try {
    await once(legacy, 'spawn')
    const legacyPid = legacy.pid!
    vi.stubEnv('FAKE_LEGACY_PID', String(legacyPid))
    vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', '1')
    const legacySocket = await launchTmuxSocket()
    const observed = new SessionPaneRoots()
    for (const [sessionId, socket, pid] of [
      ['legacy', legacySocket, legacyPid],
      ['managed', 'managed-test', process.pid],
    ] as const) {
      const start = parseProcessStat(await readFile(`/proc/${pid}/stat`, 'utf8'))!.startTime
      await observed.observe(sessionId, { rootPid: pid, target: tmuxTarget('%0', socket) }, pid, start)
    }
    vi.stubEnv('FAKE_UNREADABLE_SOCKET', inherited ?? 'default')
    expect(await observed.listSessionPaneRoots()).toEqual([
      { sessionId: 'managed', panePid: process.pid, paneStartTime: expect.any(Number) },
    ])
    vi.stubEnv('FAKE_UNREADABLE_SOCKET', undefined)
    expect((await observed.listSessionPaneRoots()).map(({ sessionId }) => sessionId)).toEqual(['legacy', 'managed'])
  } finally {
    legacy.kill()
    await exited
  }
})
