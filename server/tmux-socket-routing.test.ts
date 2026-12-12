import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { findActiveCopilotProcesses, stopActiveCopilotSession } from './active-sessions.js'
import { TmuxTerminalSessionController } from './terminal-session.js'

const roots: string[] = []

afterEach(async () => {
  vi.unstubAllEnvs()
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function fakeTmux() {
  const root = await mkdtemp(path.join(tmpdir(), 'ar-socket-mock-'))
  roots.push(root)
  const log = path.join(root, 'commands.jsonl')
  const binary = path.join(root, 'tmux')
  await writeFile(binary, `#!${process.execPath}
const { appendFileSync } = require('node:fs')
const args = process.argv.slice(2)
appendFileSync(process.env.FAKE_TMUX_LOG, JSON.stringify({
  args, tmux: process.env.TMUX ?? null, pane: process.env.TMUX_PANE ?? null,
}) + '\\n')
const socket = args[0] === '-L' ? args.shift() && args.shift() : 'default'
if (args[0] === 'list-sessions') console.log('agentic-remote\\t0\\t1')
else if (args[0] === 'list-panes') {
  const pid = socket === 'managed-test' ? process.env.FAKE_MANAGED_PID || process.ppid : process.env.FAKE_LEGACY_PID || 99999999
  console.log(args.at(-1) === '#{pane_pid}' ? pid : pid + '\\t%0')
}
else if (args[0] === 'capture-pane') console.log(socket)
else if (args[0] === 'send-keys') console.log('sent')
else { process.stderr.write('end of fake launch\\n'); process.exitCode = 1 }
`)
  await chmod(binary, 0o700)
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
  [undefined, undefined, undefined],
  ['managed-test', undefined, 'managed-test'],
  ['managed-test', '1', undefined],
] as const)('routes new windows and startup probes with socket %s and pause %s', async (configured, pause, socket) => {
  const calls = await fakeTmux()
  vi.stubEnv('AGENTIC_REMOTE_TMUX_SOCKET', configured)
  vi.stubEnv('AGENTIC_REMOTE_TMUX_LEGACY_LAUNCH', pause)
  const controller = new TmuxTerminalSessionController({ sessionScope: async () => false })
  const id = randomUUID()
  await expect(controller.create(id, '/work', 'Sample')).rejects.toThrow('end of fake launch')
  await expect(controller.probeStartup(id, '/work')).rejects.toThrow('end of fake launch')
  const entries = await calls()
  const prefix = socket ? ['-L', socket] : []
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

it.skipIf(process.platform !== 'linux')('discovers both cohorts after cutover and stops only the requested session', async () => {
  await fakeTmux()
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
    await stopActiveCopilotSession(managed.id)
    await managed.exited
    expect((await findActiveCopilotProcesses()).map(({ sessionId }) => sessionId)).toEqual([legacy.id])
  } finally {
    for (const { child } of fixtures) {
      if (child.exitCode === null && child.signalCode === null) child.kill()
    }
    await Promise.all(fixtures.map(({ exited }) => exited))
  }
})

it('addresses the dedicated pane when the default server also has pane %0', async () => {
  const calls = await fakeTmux()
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
