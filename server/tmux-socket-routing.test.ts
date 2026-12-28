import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import type { SessionEvent } from '@github/copilot-sdk'
import { findActiveCopilotProcesses, findActiveCopilotSessions, stopActiveCopilotSession } from './active-sessions.js'
import { AgentService, type CopilotClientLike } from './agent-service.js'
import { allowFastTmuxMock } from './fast-tmux-guard.js'
import { parseProcessStat } from './host-telemetry/process-proc.js'
import { SessionPaneRoots } from './host-telemetry/session-pane-roots.js'
import { SessionStore } from './session-store.js'
import { parseTerminalPermission, TmuxTerminalSessionController } from './terminal-session.js'
import { terminalApprovalFixtures, terminalApprovalPane } from './terminal-approval-fixtures.js'
import { mcpPermissionPane, readyComposer } from './terminal-test-fixtures.js'
import { launchTmuxSocket, tmuxSockets, tmuxTarget } from './tmux-socket-routing.js'

const persistence = vi.hoisted(() => ({ beforeRename: undefined as ((destination: unknown) => Promise<void>) | undefined }))
vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    rename: async (...args: Parameters<typeof actual.rename>) => {
      await persistence.beforeRename?.(args[1])
      return actual.rename(...args)
    },
  }
})

const roots: string[] = []

afterEach(async () => {
  persistence.beforeRename = undefined
  vi.unstubAllEnvs()
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function fakeTmux() {
  const root = await mkdtemp(path.resolve(tmpdir(), 'ar-socket-mock-'))
  roots.push(root)
  const log = path.join(root, 'commands.jsonl')
  const binary = path.join(root, 'tmux')
  await writeFile(binary, `#!${process.execPath}
const { appendFileSync, readFileSync, writeFileSync } = require('node:fs')
const args = process.argv.slice(2)
// Stands in for a host where starting tmux is slow, such as WSL.
if (process.env.FAKE_TMUX_DELAY_MS) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(process.env.FAKE_TMUX_DELAY_MS))
appendFileSync(process.env.FAKE_TMUX_LOG, JSON.stringify({
  args, tmux: process.env.TMUX ?? null, pane: process.env.TMUX_PANE ?? null,
}) + '\\n')
const socket = args[0] === '-L' || args[0] === '-S' ? args.shift() && args.shift() : 'default'
if (args[0] === 'source-file' && args[1] === '-') {
  const command = readFileSync(0, 'utf8').trimEnd()
  const parsed = /^if-shell -F -t (%\\d+) "([^"]+)" "([^"]+)" "([^"]+)"$/.exec(command)
  if (!parsed) process.exit(65)
  const bytes = [...parsed[2].matchAll(/\\\\([0-3][0-7]{2})/g)].map((match) => parseInt(match[1], 8))
  if (bytes.length * 4 !== parsed[2].length) process.exit(65)
  args.splice(0, args.length, 'if-shell', '-F', '-t', parsed[1], Buffer.from(bytes).toString('utf8'), parsed[3], parsed[4])
}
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
else if (args[0] === 'capture-pane') console.log(process.env.FAKE_PANE ? readFileSync(process.env.FAKE_PANE, 'utf8') : socket)
else if (args[0] === 'display-message' && args[4]?.includes('#{pane_in_mode}')) {
  console.log(args[3] + '\\t42\\t' + (process.env.FAKE_COPY_MODE || '0'))
  if (args.includes('capture-pane')) console.log(readFileSync(process.env.FAKE_PANE, 'utf8'))
}
else if (args[0] === 'if-shell' && args[4]?.includes('#{pane_in_mode}')) {
  const command = args[5].split(' ; ')[0].split(' ')
  const beforeEnter = process.env.FAKE_PANE_AT_ENTER
  if (beforeEnter && command.includes('Enter')) writeFileSync(process.env.FAKE_PANE, beforeEnter)
  if (process.env.FAKE_PANE_AT_SEND) writeFileSync(process.env.FAKE_PANE, process.env.FAKE_PANE_AT_SEND)
  const rows = readFileSync(process.env.FAKE_PANE, 'utf8').split('\\n')
  const height = /#\\{==:#\\{pane_height\\},(\\d+)\\}/.exec(args[4])
  const rowMatches = [...args[4].matchAll(/#\\{==:#\\{C\\/r:((?:#[#{}:,]|[^#}])+?)\\},(\\d+)\\}/g)]
  const sameRows = rowMatches.every(([, pattern, at]) => {
    const expression = new RegExp(pattern.replace(/#([#{},])/g, '$1')
      .replaceAll('[[:space:]]', '\\\\s').replaceAll('[[:digit:]]', '\\\\d'))
    return rows.findIndex((row) => expression.test(row.trimEnd())) + 1 === Number(at)
  })
  if (process.env.FAKE_COPY_MODE === '1' || process.env.FAKE_MODE_AT_SEND === '1' ||
      (height && Number(height[1]) !== rows.length) || !sameRows) console.log('changed')
  else {
    appendFileSync(process.env.FAKE_TMUX_LOG, JSON.stringify({ args: command }) + '\\n')
    if (process.env.FAKE_MOVED_PANE && command.some((key) => key === 'Up' || key === 'Down')) {
      writeFileSync(process.env.FAKE_PANE, process.env.FAKE_MOVED_PANE)
    }
    if (process.env.FAKE_TIMEOUT_AFTER_KEY && command.includes(process.env.FAKE_TIMEOUT_AFTER_KEY === '1' ? 'Escape' : process.env.FAKE_TIMEOUT_AFTER_KEY)) setTimeout(() => {}, 8_000)
    else console.log('sent')
  }
}
else if (args[0] === 'send-keys') {
  if (process.env.FAKE_PANE && process.env.FAKE_MOVED_PANE && args.some((key) => key === 'Up' || key === 'Down')) {
    writeFileSync(process.env.FAKE_PANE, process.env.FAKE_MOVED_PANE)
  }
  console.log('sent')
}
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

const mcpRequests = async () => [{
  requestId: 'native-request',
  toolName: 'list_branches', toolTitle: 'List branches',
  serverName: 'source-control', serverDisplayName: 'Source Control',
  args: { repository: 'example' },
}]

async function fakePermission(pane: string) {
  const calls = await fakeTmux()
  const file = path.join(roots.at(-1)!, 'permission-pane')
  const setPane = (frame: string) => writeFile(file, frame)
  await setPane(pane)
  vi.stubEnv('FAKE_PANE', file)
  const owner = vi.fn(async () => ({ pid: 123, rootPid: 42, target: tmuxTarget('%1', 'managed-test') }))
  const controller = new TmuxTerminalSessionController()
  Object.assign(controller, { owner })
  const keys = async () => (await calls()).flatMap(({ args }) => {
    const send = args.indexOf('send-keys')
    return send < 0 ? [] : [args.slice(send + 3)]
  })
  return { controller, setPane, keys, owner }
}

function fakePermissionService(root: string, controller: TmuxTerminalSessionController, sessionId: string, events: SessionEvent[]) {
  const client: CopilotClientLike = {
    start: async () => {}, stop: async () => [],
    listSessions: async () => [], deleteSession: async () => {},
    createSession: async () => { throw new Error('SDK session was created') },
    resumeSession: async () => { throw new Error('SDK session was resumed') },
    rpc: {
      commands: { list: async () => ({ commands: [] }) },
      models: { list: async () => ({ models: [{ id: 'fixture', name: 'Fixture', capabilities: {} }] }) },
    },
  }
  return new AgentService(
    new SessionStore(path.join(root, 'state')), client,
    async () => [{ id: sessionId, cwd: root, updatedAt: new Date().toISOString(), title: 'Review fixture' }],
    async () => {}, async () => events, async () => String(events.length), controller,
    async () => undefined, async () => undefined,
  )
}

const reviewPlan = '# Review the release index\nKeep archived notes read-only.'
const terminalPlanPane = (plan = reviewPlan, selected = 1, width = 104) => [
  '╭' + '─'.repeat(width + 2) + '╮',
  ...[
    'Plan approval', ...plan.split('\n'),
    `${selected === 1 ? '❯' : ' '} 1. Exit plan only`,
    `${selected === 2 ? '❯' : ' '} 2. Accept plan and continue in Autopilot execution mode`,
    '↑/↓ to navigate · enter to select · esc to cancel',
  ].map((line) => `│ ${line.padEnd(width - (line.match(/漢/gu)?.length ?? 0))} │`),
  '╰' + '─'.repeat(width + 2) + '╯',
].join('\n')
const planRequested = (requestId = 'native-plan', planContent = reviewPlan): SessionEvent => ({
  type: 'exit_plan_mode.requested', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
  ephemeral: true, data: { requestId, summary: 'Review the release index', planContent,
    actions: ['exit_only', 'autopilot'], recommendedAction: 'autopilot' },
})
const planCompleted = (requestId: string): SessionEvent => ({
  type: 'exit_plan_mode.completed', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
  ephemeral: true, data: { requestId, selectedAction: 'exit_only', approved: true },
})
const planSuccessorTurn = (): SessionEvent => ({
  type: 'assistant.turn_start', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
  data: { turnId: 'new-turn' },
})

it('answers only the advertised terminal plan row with a guarded Enter and never replays it', async () => {
  const { controller, keys, setPane } = await fakePermission(terminalPlanPane())
  vi.stubEnv('FAKE_MOVED_PANE', terminalPlanPane(reviewPlan, 2))
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    const card = await vi.waitFor(() => {
      const request = service.getSession(id)?.pendingUserInput
      expect(request?.planApproval).toMatchObject({ provider: 'copilot', backend: 'terminal', markdown: reviewPlan,
        actions: ['exit_only', 'autopilot'] })
      return request!
    })
    const reply = { action: 'accept' as const, answer: '', wasFreeform: false, planAction: 'autopilot' as const }
    let release = () => {}
    const blocked = new Promise<void>((resolve) => { release = resolve })
    const reserve = service.store.reserveTerminalPlanDelivery.bind(service.store)
    const save = vi.spyOn(service.store, 'reserveTerminalPlanDelivery').mockImplementationOnce(async (...args) => {
      await blocked
      return reserve(...args)
    })
    const replying = service.replyUserInput(id, card.requestId, reply)
    try {
      await vi.waitFor(() => expect(save).toHaveBeenCalledOnce())
      expect(await keys()).toEqual([['Down']])
    } finally {
      release()
    }
    const sent = await replying
    expect(await keys()).toEqual([['Down'], ['Enter']])
    expect(sent.pendingUserInput?.planApproval).toMatchObject({ actions: [], terminalState: 'submitted' })
    await expect(service.replyUserInput(id, card.requestId, reply)).rejects.toMatchObject({ statusCode: 409 })
    expect(await keys()).toEqual([['Down'], ['Enter']])
    events.push({ type: 'exit_plan_mode.completed', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
      ephemeral: true, data: { requestId: 'native-plan', selectedAction: 'autopilot', approved: true } })
    await setPane(readyComposer())
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    expect(service.store.terminalPlanDelivery(id, 'native-plan')).toBeUndefined()
  } finally {
    await service.stop()
  }
})

it.each(['missing request', 'mismatched plan', 'ambiguous selection', 'hidden extra row', 'clipped footer',
  'clipped unlogged footer', 'clipped unlogged top border', 'clipped logged top border',
  'unlogged repeat of a completed plan', 'same plan text with different native actions',
  'clipped footer with different native actions', 'new clipped menu with a hidden extra action',
  'new clipped menu with only a partial marker', 'new hard line break',
  'new hard break inside a short token', 'identical request after completion',
  'newer image-only request', 'pane replaced before Enter'] as const)(
  'keeps terminal plan approval no-key when there is a %s',
  async (scenario) => {
    let pane = terminalPlanPane(scenario === 'mismatched plan' ? '# Different plan' : reviewPlan, scenario === 'ambiguous selection' ? 0 : 1)
    if (scenario === 'clipped footer') pane = pane.replace(' · esc to cancel', '')
    if (scenario === 'clipped unlogged footer') pane = pane.split('\n').slice(0, -2).join('\n')
    if (scenario === 'clipped unlogged top border' || scenario === 'clipped logged top border') {
      pane = pane.split('\n').slice(1).join('\n')
    }
    if (scenario === 'same plan text with different native actions' || scenario === 'clipped footer with different native actions') {
      pane = pane.replace('Exit plan only', 'Start interactively')
    }
    if (scenario === 'clipped footer with different native actions') pane = pane.split('\n').slice(0, -2).join('\n')
    if (scenario === 'new clipped menu with a hidden extra action') {
      pane = pane.split('\n').flatMap((line) => line.includes('↑/↓')
        ? [`│ ${'  3. Start interactively'.padEnd(104)} │`, line] : [line]).slice(0, -3).join('\n')
    }
    if (scenario === 'new clipped menu with only a partial marker') {
      pane = pane.split('\n').slice(0, -1).map((line) => line.includes('↑/↓') ? `│ ${'↑/'.padEnd(104)} │` : line).join('\n')
    }
    if (scenario === 'new hard line break') {
      pane = terminalPlanPane(reviewPlan.replace('notes read-only.', 'notes\nread-only.'))
    }
    if (scenario === 'new hard break inside a short token') {
      pane = terminalPlanPane(reviewPlan.replace('read-only.', 'read-\nonly.'))
    }
    if (scenario === 'hidden extra row') {
      pane = pane.split('\n').flatMap((line) => line.includes('↑/↓')
        ? [`│ ${'Press Enter to confirm'.padEnd(104)} │`, `│ ${'  3. Approve all'.padEnd(104)} │`, line] : [line]).join('\n')
    }
    const { controller, keys } = await fakePermission(pane)
    if (scenario === 'pane replaced before Enter') {
      vi.stubEnv('FAKE_PANE_AT_ENTER', terminalPlanPane('# Different plan'))
    }
    const id = randomUUID()
    const events = scenario === 'missing request' || scenario === 'clipped unlogged footer' ||
      scenario === 'clipped unlogged top border' ? [] : [planRequested()]
    if (scenario === 'unlogged repeat of a completed plan') {
      events.push(planCompleted('native-plan'), planSuccessorTurn())
    }
    if (scenario === 'same plan text with different native actions' || scenario === 'clipped footer with different native actions' ||
        scenario === 'new clipped menu with a hidden extra action' || scenario === 'new clipped menu with only a partial marker' ||
        scenario === 'new hard line break' || scenario === 'new hard break inside a short token') events.push(planCompleted('native-plan'))
    if (scenario === 'identical request after completion') {
      events.push({ type: 'exit_plan_mode.completed', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
        ephemeral: true, data: { requestId: 'native-plan', selectedAction: 'exit_only', approved: true } })
      events.push(planRequested('replacement-plan'))
    }
    if (scenario === 'newer image-only request') {
      const request = planRequested('blank-plan')
      if (request.type === 'exit_plan_mode.requested') request.data.planContent = '![](https://example.test/blank.png)'
      events.push(request)
    }
    const service = fakePermissionService(roots.at(-1)!, controller, id, events)
    try {
      await service.start()
      const card = await vi.waitFor(() => {
        const request = service.getSession(id)?.pendingUserInput
        expect(request?.planApproval).toMatchObject({ backend: 'terminal',
          actions: scenario === 'pane replaced before Enter' ? ['exit_only', 'autopilot'] : [] })
        return request!
      })
      await expect(service.replyUserInput(id, card.requestId, {
        action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only',
      })).rejects.toMatchObject({ statusCode: 409 })
      if (scenario !== 'pane replaced before Enter') {
        await expect(service.cancel(id)).rejects.toMatchObject({ statusCode: 409 })
      }
      expect(await keys()).toEqual([])
    } finally {
      await service.stop()
    }
  },
)

it.each(['same', 'wrapped', 'top-clipped', 'footer-clipped', 'bottom-clipped', 'footer missing above the bottom border',
  'footer clipped to ↑', 'footer clipped to ↑/'] as const)('clears a completed terminal plan when the %s menu remains painted', async (redraw) => {
  const { controller, setPane, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    expect(service.getSession(id)?.pendingUserInput?.planApproval?.actions).toContain('exit_only')
    events.push(planCompleted('native-plan'))
    let pane = terminalPlanPane(reviewPlan, 2)
    if (redraw === 'wrapped') {
      pane = pane.split('\n').flatMap((line) => line.includes('Accept plan')
        ? [`│ ${'❯ 2. Accept plan and continue'.padEnd(104)} │`, `│ ${'in Autopilot execution mode'.padEnd(104)} │`] : [line]).join('\n')
    } else if (redraw === 'top-clipped') {
      pane = pane.split('\n').slice(1).join('\n')
    } else if (redraw === 'footer-clipped') {
      pane = pane.replace(' · esc to cancel', '')
    } else if (redraw === 'bottom-clipped') {
      pane = pane.replace(' · esc to cancel', '').split('\n').slice(0, -1).join('\n')
    } else if (redraw === 'footer missing above the bottom border') {
      pane = pane.split('\n').filter((line) => !line.includes('↑/↓')).join('\n')
    } else if (redraw === 'footer clipped to ↑' || redraw === 'footer clipped to ↑/') {
      const marker = redraw.endsWith('/') ? '↑/' : '↑'
      pane = pane.split('\n').map((line) => line.includes('↑/↓') ? `│ ${marker.padEnd(104)} │` : line).join('\n')
    }
    await setPane(pane)
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it.each(['intact', 'footer-clipped'] as const)('does not restore a completed %s menu without the hub binding', async (redraw) => {
  const pane = terminalPlanPane()
  const { controller, keys } = await fakePermission(
    redraw === 'intact' ? pane : pane.replace(' · esc to cancel', '').split('\n').slice(0, -1).join('\n'),
  )
  const id = randomUUID()
  const events = [planRequested(), planCompleted('native-plan')]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it.each(['words', 'long token', 'CJK token'] as const)('clears a completed terminal plan after a resize wraps %s', async (wrap) => {
  const title = '# Review archive references'
  const line = wrap === 'words'
    ? 'Keep archived notes read-only. '.repeat(4).trimEnd()
    : wrap === 'CJK token' ? '漢'.repeat(50) : `ArchiveReference-${'x'.repeat(100)}`
  const markdown = `${title}\n${line}`
  const { controller, setPane, keys } = await fakePermission(terminalPlanPane(markdown, 1, 140))
  const id = randomUUID()
  const events = [planRequested('native-plan', markdown)]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    expect(service.getSession(id)?.pendingUserInput?.planApproval?.actions).toContain('exit_only')
    const split = wrap === 'words' ? line.lastIndexOf(' ', 80) : wrap === 'CJK token' ? 40 : 80
    const wrapped = `${title}\n${line.slice(0, split)}\n${line.slice(split).trimStart()}`
    await setPane(terminalPlanPane(wrapped, 1, 80))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput?.planApproval).toMatchObject({
      terminalState: 'review-in-terminal', actions: [],
    })
    events.push(planCompleted('native-plan'))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it('offers only a handoff when a later unlogged terminal plan repeats a previously bound plan', async () => {
  const { controller, setPane, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    expect(service.getSession(id)?.pendingUserInput?.planApproval?.actions).toContain('exit_only')
    events.push(planCompleted('native-plan'), planSuccessorTurn())
    await setPane(terminalPlanPane(reviewPlan, 2))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput?.planApproval).toMatchObject({
      terminalState: 'review-in-terminal', actions: [],
    })
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it('verifies a plan containing an ordered list using the native menu at the footer', async () => {
  const markdown = `${reviewPlan}\n\n1. Group the release notes.\n2. Check missing headings.`
  const { controller, keys } = await fakePermission(terminalPlanPane(markdown))
  const id = randomUUID()
  const service = fakePermissionService(roots.at(-1)!, controller, id, [planRequested('native-plan', markdown)])
  try {
    await service.start()
    const card = service.getSession(id)?.pendingUserInput
    expect(card?.planApproval).toMatchObject({ markdown, actions: ['exit_only', 'autopilot'] })
    await service.replyUserInput(id, card!.requestId, {
      action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only',
    })
    expect(await keys()).toEqual([['Enter']])
  } finally {
    await service.stop()
  }
})

it('does not send Enter when the provider replaces an identical plan during the final pane capture', async () => {
  const { controller, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    const card = service.getSession(id)!.pendingUserInput!
    const reserve = service.store.reserveTerminalPlanDelivery.bind(service.store)
    let reserved = false
    vi.spyOn(service.store, 'reserveTerminalPlanDelivery').mockImplementationOnce(async (...args) => {
      const saved = await reserve(...args)
      reserved = true
      return saved
    })
    const capture = controller['captureApprovalInput'].bind(controller)
    const pane = controller as unknown as { captureApprovalInput: typeof capture }
    vi.spyOn(pane, 'captureApprovalInput').mockImplementation(async (owner) => {
      const captured = await capture(owner)
      if (reserved) {
        reserved = false
        events.push(planCompleted('native-plan'), planRequested('replacement-plan'))
      }
      return captured
    })
    await expect(service.replyUserInput(id, card.requestId, {
      action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only',
    })).rejects.toMatchObject({ statusCode: 409 })
    expect(await keys()).toEqual([])
    expect(service.store.terminalPlanDelivery(id, 'native-plan')).toBeUndefined()
  } finally {
    await service.stop()
  }
})

it('reclaims confirmed terminal delivery fences at capacity without removing unresolved ones', async () => {
  const { controller, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const historical = Array.from({ length: 127 }, (_, index) => `confirmed-${index}`)
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    await service.store.updateIf(id, (session) => {
      session.terminalPlanDeliveries = [
        ...historical.map((nativeId) => ({ nativeId, intent: 'accept' as const, state: 'submitted' as const })),
        { nativeId: 'unresolved', intent: 'accept', state: 'uncertain' },
      ]
      return true
    })
    events.unshift(...historical.map(planCompleted), ...Array.from({ length: 260 }, () => ({
      type: 'session.info' as const, id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
      data: { infoType: 'fixture', message: 'Unrelated activity' },
    })))
    await service.refreshTranscripts()
    const card = service.getSession(id)?.pendingUserInput
    expect(card?.planApproval?.actions).toEqual(['exit_only', 'autopilot'])
    expect(service.store.terminalPlanDelivery(id, 'confirmed-0')).toBeUndefined()
    expect(service.store.terminalPlanDelivery(id, 'unresolved')).toMatchObject({ state: 'uncertain' })
    await service.replyUserInput(id, card!.requestId, {
      action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only',
    })
    expect(await keys()).toEqual([['Enter']])
  } finally {
    await service.stop()
  }
})

it('keeps the same card when verified choices become terminal-only for the same provider request', async () => {
  const pane = terminalPlanPane()
  const { controller, setPane, keys } = await fakePermission(pane)
  const id = randomUUID()
  const service = fakePermissionService(roots.at(-1)!, controller, id, [planRequested()])
  try {
    await service.start()
    const requestId = service.getSession(id)!.pendingUserInput!.requestId
    await setPane(pane.replace(' · esc to cancel', ''))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toMatchObject({
      requestId, planApproval: { terminalState: 'review-in-terminal', actions: [] },
    })
    await setPane(pane)
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toMatchObject({
      requestId, planApproval: { actions: ['exit_only', 'autopilot'] },
    })
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it('does not rebind the same plan after the completed frame repaints over a witnessed composer', async () => {
  const { controller, setPane, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    expect(service.getSession(id)?.pendingUserInput?.planApproval?.actions).toContain('exit_only')
    events.push({ type: 'exit_plan_mode.completed', id: randomUUID(), parentId: null, timestamp: new Date().toISOString(),
      ephemeral: true, data: { requestId: 'native-plan', selectedAction: 'exit_only', approved: true } })
    await setPane(readyComposer())
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput).toBeUndefined()
    await setPane(terminalPlanPane())
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 2_100)
    events.push(planRequested('replacement-plan'))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput?.planApproval).toMatchObject({
      terminalState: 'review-in-terminal', actions: [],
    })
    expect(await keys()).toEqual([])
  } finally {
    vi.useRealTimers()
    await service.stop()
  }
})

it('offers the same verified choices again after the send guard proves no key was sent', async () => {
  const pane = terminalPlanPane()
  const { controller, setPane, keys } = await fakePermission(pane)
  const id = randomUUID()
  const service = fakePermissionService(roots.at(-1)!, controller, id, [planRequested()])
  try {
    await service.start()
    const requestId = service.getSession(id)!.pendingUserInput!.requestId
    const reserve = service.store.reserveTerminalPlanDelivery.bind(service.store)
    vi.spyOn(service.store, 'reserveTerminalPlanDelivery').mockImplementationOnce(async (...args) => {
      const saved = await reserve(...args)
      await service.refreshTranscripts()
      expect(service.getSession(id)?.pendingUserInput?.planApproval?.terminalState).toBe('uncertain')
      vi.stubEnv('FAKE_PANE_AT_ENTER', terminalPlanPane('# Different plan'))
      return saved
    })
    await expect(service.replyUserInput(id, requestId, {
      action: 'accept', answer: '', wasFreeform: false, planAction: 'exit_only',
    })).rejects.toMatchObject({ statusCode: 409 })
    vi.stubEnv('FAKE_PANE_AT_ENTER', undefined)
    await setPane(pane)
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingUserInput?.planApproval?.actions).toEqual(['exit_only', 'autopilot'])
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

it.each(['redraw', 'restarted process', 'foreground completion'] as const)(
  'never revives a submitted terminal plan when there is a %s',
  async (scenario) => {
    const pane = terminalPlanPane()
    const { controller, setPane, keys } = await fakePermission(pane)
    const root = roots.at(-1)!
    const id = randomUUID()
    const events = [planRequested()]
    let service = fakePermissionService(root, controller, id, events)
    try {
      await service.start()
      const card = service.getSession(id)!.pendingUserInput!
      const reply = { action: 'accept' as const, answer: '', wasFreeform: false, planAction: 'exit_only' as const }
      if (scenario === 'restarted process') vi.stubEnv('FAKE_TIMEOUT_AFTER_KEY', 'Enter')
      await service.replyUserInput(id, card.requestId, reply)
      expect(await keys()).toEqual([['Enter']])
      if (scenario === 'restarted process') {
        await service.stop()
        const fresh = await fakePermission(pane)
        service = fakePermissionService(root, fresh.controller, id, events)
        await service.start()
        expect(service.getSession(id)?.pendingUserInput?.planApproval).toMatchObject({ actions: [], terminalState: 'uncertain' })
        expect(await fresh.keys()).toEqual([])
      } else {
        if (scenario === 'redraw') {
          await setPane(pane.split('\n').flatMap((line) => line.includes('Accept plan')
            ? [`│ ${'  2. Accept plan and continue'.padEnd(104)} │`, `│ ${'in Autopilot execution mode'.padEnd(104)} │`] : [line]).join('\n'))
        } else {
          events.push({ id: randomUUID(), parentId: null, timestamp: new Date().toISOString(), type: 'session.idle', ephemeral: true, data: {} })
        }
        await service.refreshTranscripts()
        const plan = service.getSession(id)?.pendingUserInput?.planApproval
        if (scenario === 'redraw') expect(plan).toMatchObject({ actions: [], terminalState: 'submitted' })
        else expect(plan).toBeUndefined()
        expect(await keys()).toEqual([['Enter']])
      }
    } finally {
      await service.stop()
    }
  },
)

it('allows acknowledged Stop to send one guarded Escape for an active terminal plan', async () => {
  const { controller, setPane, keys } = await fakePermission(terminalPlanPane())
  const id = randomUUID()
  const events = [planRequested()]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    const stopping = service.cancelWithAck(id, 3_000)
    try {
      await vi.waitFor(async () => expect(await keys()).toEqual([['Escape']]))
    } finally {
      events.push({ id: randomUUID(), parentId: null, timestamp: new Date().toISOString(), type: 'session.idle', ephemeral: true, data: {} })
      await setPane(readyComposer())
      await service.refreshTranscripts()
      await stopping
    }
    expect(await keys()).toEqual([['Escape']])
  } finally {
    await service.stop()
  }
})

async function answersNativeApproval(fixture: typeof terminalApprovalFixtures[number]) {
  const pane = terminalApprovalPane(fixture)
  const { controller, keys, setPane } = await fakePermission(pane)
  const sessionId = randomUUID()
  const events: SessionEvent[] = [{
    type: 'permission.requested', id: 'opened', parentId: null, timestamp: new Date().toISOString(),
    data: { ...fixture.request, requestId: 'native' },
  }]
  const service = fakePermissionService(roots.at(-1)!, controller, sessionId, events)
  try {
    await service.start()
    const request = service.getSession(sessionId)?.pendingPermission
    expect(request).toMatchObject({
      title: fixture.title,
      options: [
        { optionId: 'terminal:allow', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
      ],
    })
    const yes = fixture.choices.indexOf('Yes') + 1
    const sent = yes === 1 ? [['Enter']] : [['Down'], ['Enter']]
    vi.stubEnv('FAKE_MOVED_PANE', terminalApprovalPane(fixture, yes))
    const reply = service.replyPermission(sessionId, request!.requestId, 'terminal:allow')
    const observed = reply.catch((error: unknown) => error)
    try {
      // Down, the recheck that confirms the new row and the guarded Enter each
      // start tmux, which can take longer than waitFor's default second.
      await vi.waitFor(async () => expect(await keys()).toEqual(sent), { timeout: 10_000 })
      events.push({
        type: 'permission.completed', id: 'done', parentId: 'opened', timestamp: new Date().toISOString(),
        data: { requestId: 'native', result: { kind: 'approved' } },
      })
      expect((await reply).pendingPermission).toBeUndefined()
      // Nothing more is typed once the reply has settled.
      expect(await keys()).toEqual(sent)
    } finally { await observed }
    // The test intentionally leaves the answered dialog on screen.
    await setPane(pane)
    await service.refreshTranscripts()
    expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
  } finally { await service.stop() }
}

it.each(terminalApprovalFixtures)('binds native $name to its event and never selects a broader approval', answersNativeApproval)

it('selects allow-once and then sends one guarded Enter when every tmux call is slow', async () => {
  vi.stubEnv('FAKE_TMUX_DELAY_MS', '300')
  await answersNativeApproval(terminalApprovalFixtures.find(({ name }) => name === 'path access')!)
})

it.each(['wrong path', 'different edit at the same path', 'literal trailing diff border', 'composer', 'clipped footer'] as const)(
  'shows a terminal-only card when a pending approval has a %s pane', async (scenario) => {
  const edited = scenario === 'different edit at the same path' || scenario === 'literal trailing diff border'
  const fixture = terminalApprovalFixtures.find(({ name }) => name === (edited ? 'edit' : 'read'))!
  const pane = terminalApprovalPane(fixture)
  const visible = scenario === 'wrong path' ? pane.replace('/workspace/report.md', '/workspace/other.md')
    : scenario === 'different edit at the same path' ? pane.replace('\u00a0\u00a0new', '\u00a0\u00a0other edit')
      : scenario === 'literal trailing diff border' ? pane.replace('\u00a0\u00a0new', '\u00a0\u00a0new│')
      : scenario === 'composer' ? `${pane}\n${readyComposer()}` : pane.replace('· esc to cancel', '')
  const { controller, keys } = await fakePermission(visible)
  const id = randomUUID()
  const events: SessionEvent[] = [{
    type: 'permission.requested', id: 'opened', parentId: null, timestamp: new Date().toISOString(),
    data: { ...fixture.request, requestId: 'native' },
  }]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    const request = service.getSession(id)?.pendingPermission
    expect(request).toMatchObject({ title: fixture.title, answerInTerminal: true, options: [] })
    await expect(service.replyPermission(id, request!.requestId, 'terminal:allow')).rejects.toThrow(/terminal/u)
    await expect(service.cancel(id)).rejects.toThrow(/terminal/u)
    expect(await keys()).toEqual([])
  } finally { await service.stop() }
})

it.each(['closed frame', 'missing corner', 'wrapped footer', 'only controls', 'only footer'] as const)(
  'does not send generic Escape into a clipped native approval (%s)', async (clip) => {
    const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
    const pane = terminalApprovalPane(fixture)
    const rows = pane.split('\n')
    let visible = pane.replace('· esc to cancel', '')
    if (clip === 'missing corner') visible = visible.split('\n').slice(0, -1).join('\n')
    if (clip === 'wrapped footer' || clip === 'only controls' || clip === 'only footer') {
      visible = [
        ...rows.slice(clip === 'only footer' ? -2 : clip === 'only controls' ? -5 : 0, -2),
        '│ ↑/↓ to navigate · enter to select · esc to │',
        '│ can',
      ].join('\n')
    }
    const { controller, keys } = await fakePermission(visible)
    await expect(controller.cancel('fixture')).rejects.toThrow(/answer it in the terminal/iu)
    expect(await keys()).toEqual([])
  },
)

it.each(['open frame', 'without corners', 'closed frame', 'interrupt text in body'] as const)(
  'does not interrupt a clipped approval body before its event arrives (%s)', async (clip) => {
    const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
    const pane = terminalApprovalPane(clip === 'interrupt text in body'
      ? { ...fixture, body: ['Working - esc interrupt'] }
      : fixture).split('\n')
    const firstOption = pane.findIndex((row) => row.includes('❯ 1.'))
    const body = pane.slice(clip === 'without corners' ? 1 : 0, firstOption)
    if (clip === 'closed frame') body.push(pane.at(-1)!)
    const { controller, keys } = await fakePermission(body.join('\n'))
    const turnOpen = vi.fn(async () => true)
    await expect(controller.cancel('fixture', { turnOpen })).rejects.toThrow(/answer it in the terminal/iu)
    expect(await keys()).toEqual([])
    expect(turnOpen).not.toHaveBeenCalled()
  },
)

it.each([
  ['prose', ['Press Enter to confirm and Esc to close the example dialog.']],
  ['split prose', ['The example screenshot says Enter to confirm.', 'Esc to close the sample view.']],
  ['footer-shaped text', ['❯ Example picker item', '↑/↓ navigate · enter confirm · esc close']],
  ['footer-shaped text in a closed box', ['❯ Example picker item', '↑/↓ navigate · enter confirm · esc close']],
  ['legacy footer-shaped text', ['> Example picker item', 'esc close · enter select']],
] as const)('does not send Escape when a clipped approval body contains %s', async (label, body) => {
  const hook = terminalApprovalFixtures.find(({ name }) => name === 'hook')!
  const rows = terminalApprovalPane({ ...hook, body: [...body] }).split('\n')
  const question = rows.findIndex((row) => row.includes(hook.question!))
  const region = rows.slice(0, question)
  if (label === 'footer-shaped text in a closed box') region.push(rows.at(-1)!)
  const { controller, keys } = await fakePermission(region.join('\n'))
  await expect(controller.cancel('fixture', { turnOpen: async () => true })).rejects.toThrow(/answer it in the terminal/iu)
  expect(await keys()).toEqual([])
})

it('still interrupts unframed work when only the event log shows the turn is open', async () => {
  const { controller, keys } = await fakePermission([
    ' /workspace                                         Session: 0 AIC used',
    '────────────────────────────────────────────────────────────',
    '❯',
    '────────────────────────────────────────────────────────────',
    ' ◉ Working · 52.1 KiB · esc to stop',
  ].join('\n'))
  const turnOpen = vi.fn(async () => true)
  await expect(controller.cancel('fixture', { turnOpen })).resolves.toBe(true)
  expect(turnOpen).toHaveBeenCalledOnce()
  expect(await keys()).toEqual([['-H', '03']])
})

it('keeps Stop working for a legacy shell approval with a file-operation title', async () => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'sandbox command')!
  const { controller, keys } = await fakePermission(terminalApprovalPane({
    ...fixture,
    heading: 'Update file',
    body: ['printf fixture'],
    question: 'Do you want to run this command?',
    choices: ['Yes', 'No, and tell Copilot what to do differently'],
  }))
  await expect(controller.pendingPermission('fixture')).resolves.toMatchObject({ title: 'Update file' })
  await expect(controller.cancel('fixture')).resolves.toBe(true)
  expect(await keys()).toEqual([['Escape']])
})

it('dismisses the current non-approval overlay above an older approval frame', async () => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
  const { controller, keys } = await fakePermission([
    terminalApprovalPane(fixture),
    '╭─────────────────────────────────────╮',
    '│ Select a model                      │',
    '│ ❯ 1. Example model                  │',
    '│ ↑/↓ navigate · enter select · esc back │',
    '╰─────────────────────────────────────╯',
  ].join('\n'))
  await expect(controller.cancel('fixture')).resolves.toBe(true)
  expect(await keys()).toEqual([['Escape']])
})

it.each([
  ['model', [
    '❯ Auto                       —          —',
    '❯  Search models…',
    '↑/↓ to navigate · ←/→ reasoning effort · tab context window ·',
    'recommended · enter to select · esc to cancel',
  ]],
  ['legacy model', [
    ' Select a model',
    ' > alternate-provider-model',
    '   fixture-model',
    ' esc close · enter select',
  ]],
  ['session', ['Select a session', '- session one', '↑/↓ to navigate · enter to select · esc to cancel']],
  ['settings', ['Settings', '❯ allowedUrls (default)', '/ search · ↑/↓ navigate · tab switch scope · enter edit', 'esc close']],
] as const)('dismisses the %s picker with unnumbered options', async (_label, rows) => {
  const { controller, keys } = await fakePermission(rows.join('\n'))
  await expect(controller.cancel('fixture')).resolves.toBe(true)
  expect(await keys()).toEqual([['Escape']])
})

it.each(['Continue with the fixture report?', 'Do you want to use this tool?'])(
  'dismisses an Ask User question with numbered Yes and No answers: %s', async (question) => {
    const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
    const pane = terminalApprovalPane({
      ...fixture,
      heading: 'Question',
      body: [],
      question,
      choices: ['Yes', 'No'],
    }).replace('↑/↓ to navigate · enter to select', '↑/↓ to select · enter to confirm')
    const { controller, keys } = await fakePermission(pane)
    await expect(controller.cancel('fixture')).resolves.toBe(true)
    expect(await keys()).toEqual([['Escape']])
  },
)

it.each(['form', 'working', 'native approval', 'clipped approval', 'only approval body', 'MCP approval'] as const)(
  'only uses a form footer to dismiss the active controls: %s', async (active) => {
    const form = ['Copilot needs information.', 'Choose a target.', 'Target:', '↑/↓ select · enter accept', '· esc cancel']
    const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
    const pane = terminalApprovalPane(fixture)
    if (active === 'working') form.push('Working - esc interrupt')
    if (active === 'native approval') form.push(pane)
    if (active === 'clipped approval') form.push(pane.replace('· esc to cancel', '').split('\n').slice(0, -1).join('\n'))
    if (active === 'only approval body') {
      const rows = pane.split('\n')
      form.push(rows.slice(0, rows.findIndex((row) => row.includes('❯ 1.'))).join('\n'))
    }
    if (active === 'MCP approval') form.push(mcpPermissionPane())
    const { controller, keys } = await fakePermission(form.join('\n'))
    if (active === 'form' || active === 'working') {
      await expect(controller.cancel('fixture')).resolves.toBe(true)
      expect(await keys()).toEqual(active === 'form' ? [['Escape']] : [['-H', '03']])
    } else {
      await expect(controller.cancel('fixture', { turnOpen: async () => true })).rejects.toThrow(/answer it in the terminal/iu)
      expect(await keys()).toEqual([])
    }
  },
)

it.each(['form with boxed field', 'hook body', 'hook body without top border'] as const)(
  'distinguishes top-level form controls from matching text inside a box: %s', async (active) => {
    const form = ['Copilot needs information.', 'Choose a target.', 'Target:']
    if (active === 'form with boxed field') {
      form.push('╭────────╮', '│ value  │', '╰────────╯', 'enter accept · tab next · esc cancel')
    } else {
      form.push('enter accept · esc cancel')
      const hook = terminalApprovalFixtures.find(({ name }) => name === 'hook')!
      const rows = terminalApprovalPane({
        ...hook,
        body: ['enter accept · tab next', '· esc cancel'],
      }).split('\n')
      form.push(...rows.slice(active === 'hook body' ? 0 : 1, rows.findIndex((row) => row.includes(hook.question!))))
    }
    const { controller, keys } = await fakePermission(form.join('\n'))
    if (active === 'form with boxed field') {
      await expect(controller.cancel('fixture')).resolves.toBe(true)
      expect(await keys()).toEqual([['Escape']])
    } else {
      await expect(controller.cancel('fixture', { turnOpen: async () => true })).rejects.toThrow(/answer it in the terminal/iu)
      expect(await keys()).toEqual([])
    }
  },
)

it('keeps native card text in the live snapshot only and the same ID when it clips', async () => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
  const pane = terminalApprovalPane(fixture)
  const { controller, keys, setPane } = await fakePermission(pane)
  const root = roots.at(-1)!
  const id = randomUUID()
  const events: SessionEvent[] = [{
    type: 'permission.requested', id: 'opened', parentId: null, timestamp: new Date().toISOString(),
    data: { ...fixture.request, requestId: 'native' },
  }]
  const service = fakePermissionService(root, controller, id, events)
  try {
    await service.start()
    const request = service.getSession(id)?.pendingPermission
    expect(request?.title).toBe(fixture.title)
    const disk = JSON.parse(await readFile(path.join(root, 'state', 'state.json'), 'utf8'))
    expect(disk.sessions[id].pendingPermission).toBeUndefined()
    expect(disk.sessions[id].activity ?? '').not.toContain('example.invalid')
    await setPane(pane.replace('· esc to cancel', ''))
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingPermission).toMatchObject({
      requestId: request!.requestId, answerInTerminal: true, options: [],
    })
    await setPane(pane)
    await service.refreshTranscripts()
    expect(service.getSession(id)?.pendingPermission).toEqual(request)
    expect(await keys()).toEqual([])
  } finally { await service.stop() }
})

it.each(['pane', 'choices'] as const)('does not reuse a native card after its %s changes', async (change) => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
  const { controller, setPane, keys, owner } = await fakePermission(terminalApprovalPane(fixture))
  const read = async () => [{ ...fixture.request, requestId: 'native' }]
  const request = await controller.pendingPermission('fixture', read)
  expect(request?.options.length).toBe(2)
  if (change === 'pane') {
    owner.mockResolvedValue({ pid: 123, rootPid: 42, target: tmuxTarget('%2', 'managed-test') })
  } else {
    await setPane(terminalApprovalPane({ ...fixture, choices: [fixture.choices[1], fixture.choices[0], fixture.choices[2]] }))
  }
  // Refused before any key: a conflict, shown with its text (#1189).
  await expect(controller.replyPermission('fixture', request!, 'terminal:stop', read)).rejects.toMatchObject({ message: 'The terminal permission request is no longer active', statusCode: 409 })
  expect(await keys()).toEqual([])
})

it.each(['repeated path spaces', 'truncated command title'] as const)('does not expose keys when the title has %s', async (variant) => {
  const name = variant === 'repeated path spaces' ? 'read' : 'sandbox command'
  const fixture = terminalApprovalFixtures.find((item) => item.name === name)!
  const pathRequest = variant === 'repeated path spaces'
  const original = pathRequest ? '/workspace/report.md' : 'printf fixture'
  const replacement = pathRequest ? '/workspace/report  draft.md' : `printf ${'fixture'.repeat(60)}`
  const permissionRequest = fixture.request.permissionRequest
  const data = {
    ...fixture.request,
    permissionRequest: permissionRequest.kind === 'read' ? { ...permissionRequest, path: replacement }
      : permissionRequest.kind === 'shell' ? { ...permissionRequest, fullCommandText: replacement } : permissionRequest,
    requestId: 'native',
  }
  const { controller, keys } = await fakePermission(terminalApprovalPane(fixture).replace(original, replacement))
  const request = await controller.pendingPermission('fixture', async () => [data])
  expect(request).toMatchObject({ answerInTerminal: true, options: [] })
  expect(await keys()).toEqual([])
})

it('denies a verified URL request only after the pane and event are rechecked', async () => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
  const { controller, keys, setPane } = await fakePermission(terminalApprovalPane(fixture))
  const id = randomUUID()
  const events: SessionEvent[] = [{
    type: 'permission.requested', id: 'opened', parentId: null, timestamp: new Date().toISOString(),
    data: { ...fixture.request, requestId: 'native' },
  }]
  const service = fakePermissionService(roots.at(-1)!, controller, id, events)
  try {
    await service.start()
    const request = service.getSession(id)?.pendingPermission
    expect(request?.options.length).toBe(2)
    await setPane(terminalApprovalPane(fixture).replace('https://example.invalid/report', 'https://example.invalid/other'))
    await expect(service.replyPermission(id, request!.requestId, 'terminal:stop')).rejects.toMatchObject({ message: 'The terminal permission request is no longer active', statusCode: 409 })
    expect(await keys()).toEqual([])
    await setPane(terminalApprovalPane(fixture))
    const stop = service.replyPermission(id, request!.requestId, 'terminal:stop')
    const observed = stop.catch((error: unknown) => error)
    try {
      await vi.waitFor(async () => expect(await keys()).toEqual([['Escape']]))
      events.push({
        type: 'permission.completed', id: 'done', parentId: 'opened', timestamp: new Date().toISOString(),
        data: { requestId: 'native', result: { kind: 'cancelled' } },
      })

      expect((await stop).pendingPermission).toBeUndefined()
    } finally { await observed }
  } finally { await service.stop() }
})

it('does not turn a verified policy-wide approval into Allow once', async () => {
  const fixture = terminalApprovalFixtures.find(({ name }) => name === 'URL policy')!
  const pane = terminalApprovalPane({ ...fixture, choices: fixture.choices.filter((choice) => choice !== 'Yes') })
  const { controller, keys } = await fakePermission(pane)
  const read = async () => [{ ...fixture.request, requestId: 'native' }]
  const request = await controller.pendingPermission('fixture', read)
  expect(request?.options.map(({ optionId }) => optionId)).toEqual(['terminal:stop'])
  await expect(controller.replyPermission('fixture', request!, 'terminal:allow', read)).rejects.toThrow(/not available/u)
  expect(await keys()).toEqual([])
})

it.each([3, 4, 5])('recognizes the live native %i-choice MCP permission only', (count) => {
  const pane = mcpPermissionPane(count)
  expect(parseTerminalPermission(pane)).toMatchObject({
    kind: 'mcp',
    title: expect.stringMatching(/List branches.*Source Control/u),
    options: [
      { optionId: 'terminal:allow', name: 'Allow once', kind: 'allow_once' },
      { optionId: 'terminal:stop', name: 'Stop', kind: 'reject_once' },
    ],
  })
  expect(parseTerminalPermission(`${pane}\n${readyComposer()}`)).toBeUndefined()
  expect(parseTerminalPermission(`${pane}\n╭─────╮\n│ Help │\n╰─────╯`)).toBeUndefined()
  expect(parseTerminalPermission(pane.replace('· esc to cancel', ''))).toBeUndefined()
})

it('does not interpret quoted MCP frames or persistent-only menus as actionable', () => {
  const pane = mcpPermissionPane()
  const quoted = ['╭────────╮', '│ Earlier pane output:', ...pane.split('\n').map((line) => `│ ${line} │`), '╰────────╯'].join('\n')
  expect(parseTerminalPermission(quoted)).toBeUndefined()
  expect(parseTerminalPermission(pane.replace('❯ 1. Yes ', '❯ 1. Yes, and approve forever '))).toBeUndefined()
})

it('preserves RTL tool and server text without treating bidi controls as menu characters', () => {
  const pane = mcpPermissionPane(3, 1, 'example', {
    tool: '\u2067عرض الفروع\u2069', server: '\u2067מקור\u2069',
  }).replace('❯ 1.', '\u2067❯ 1.\u2069')
  expect(parseTerminalPermission(pane)?.title).toBe('Use عرض الفروع from מקור')
})

it.each([[3, 2, 1, ['Up']], [4, 1, 2, ['Down']], [5, 1, 4, ['Down', 'Down', 'Down']]] as const)(
  'allows only the plain Yes in a %i-choice MCP permission', async (count, selected, wanted, move) => {
    const pane = mcpPermissionPane(count, selected)
    const { controller, keys } = await fakePermission(pane)
    const request = await controller.pendingPermission('fixture', mcpRequests)
    expect(request).toBeDefined()
    vi.stubEnv('FAKE_MOVED_PANE', mcpPermissionPane(count, wanted))
    await expect(controller.replyPermission('fixture', request!, 'terminal:allow', mcpRequests))
      .resolves.toEqual({ providerRequestId: 'native-request' })
    expect(await keys()).toEqual([move, ['Enter']])
  },
)

it('does not press Enter when navigation has brought up another MCP dialog', async () => {
  const { controller, keys } = await fakePermission(mcpPermissionPane(5))
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  vi.stubEnv('FAKE_MOVED_PANE', mcpPermissionPane(5, 4, 'different-repository'))
  await expect(controller.replyPermission('fixture', request!, 'terminal:allow', mcpRequests)).rejects.toThrow(/no longer active/u)
  expect(await keys()).toEqual([['Down', 'Down', 'Down']])
})

it('guards Enter inside tmux if a persistent choice becomes highlighted after capture', async () => {
  const { controller, keys } = await fakePermission(mcpPermissionPane())
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  vi.stubEnv('FAKE_PANE_AT_ENTER', mcpPermissionPane(3, 2))
  await expect(controller.replyPermission('fixture', request!, 'terminal:allow', mcpRequests)).rejects.toThrow(/changed/u)
  expect(await keys()).toEqual([])
})

it.each(['terminal:allow', 'terminal:stop'])('does not send %s into a same-layout replacement at commit', async (option) => {
  const { controller, keys } = await fakePermission(mcpPermissionPane())
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  vi.stubEnv('FAKE_PANE_AT_SEND', mcpPermissionPane(3, 1, 'another-repo'))
  // tmux refused the first key, so nothing was typed: a conflict, shown with its text (#1189).
  await expect(controller.replyPermission('fixture', request!, option, mcpRequests))
    .rejects.toMatchObject({ message: expect.stringMatching(/changed/u), statusCode: 409 })
  expect(await keys()).toEqual([])
})

it.each(['terminal:allow', 'terminal:stop'])('does not send %s when a new control fills the blank tail row', async (option) => {
  const pane = mcpPermissionPane()
  const { controller, keys } = await fakePermission(`${pane}\n`)
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request?.options.length).toBe(2)
  vi.stubEnv('FAKE_PANE_AT_SEND', `${pane}\nPress Enter to acknowledge this replacement`)
  await expect(controller.replyPermission('fixture', request!, option, mcpRequests)).rejects.toThrow(/changed/u)
  expect(await keys()).toEqual([])
})

it('offers terminal-only guidance if identical trailing blank rows cannot all be checked', async () => {
  const { controller, keys } = await fakePermission(`${mcpPermissionPane()}\n\n`)
  await expect(controller.pendingPermission('fixture', mcpRequests)).resolves.toMatchObject({
    answerInTerminal: true, options: [],
  })
  expect(await keys()).toEqual([])
})

it.each(['terminal:allow', 'terminal:stop'])('does not send %s if an empty row inside the frame gains content', async (option) => {
  const blank = `│ ${' '.repeat(40)} │`
  const pane = mcpPermissionPane().replace('│ Do you want to use', `${blank}\n│ Do you want to use`)
  const { controller, keys } = await fakePermission(pane)
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request?.options.length).toBe(2)
  vi.stubEnv('FAKE_PANE_AT_SEND', pane.replace(blank, '│ New confirmation                       │'))
  await expect(controller.replyPermission('fixture', request!, option, mcpRequests)).rejects.toThrow(/changed/u)
  expect(await keys()).toEqual([])
})

it('guards the original bytes of a bidi-wrapped selection and sends the plain Yes', async () => {
  const pane = mcpPermissionPane().replace('❯ 1.', '\u2067❯ 1.\u2069')
  const { controller, keys } = await fakePermission(pane)
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  await expect(controller.replyPermission('fixture', request!, 'terminal:allow', mcpRequests))
    .resolves.toEqual({ providerRequestId: 'native-request' })
  expect(await keys()).toEqual([['Enter']])
})

it('treats punctuation in a painted MCP argument as literal guard text', async () => {
  const repository = '$report, {review} #notes'
  const { controller, keys } = await fakePermission(mcpPermissionPane(3, 1, repository))
  const requests = async () => (await mcpRequests()).map((value) => ({ ...value, args: { repository } }))
  const request = await controller.pendingPermission('fixture', requests)
  expect(request).toBeDefined()
  await expect(controller.replyPermission('fixture', request!, 'terminal:stop', requests))
    .resolves.toEqual({ providerRequestId: 'native-request' })
  expect(await keys()).toEqual([['Escape']])
})

it('offers a terminal handoff rather than unusable buttons when identity rows repeat', async () => {
  const marker = mcpPermissionPane().split('\n').find((row) => row.includes('"repository"'))!
  const rows = ['    {', '      "a": 1', '    },', '    {', '      "b": 2', '    },', '    {', '      "c": 3', '    }']
  const pane = mcpPermissionPane().replace(marker, [
    '│ │   "items": [ │',
    ...rows.map((row) => `│ │ ${row} │`),
    '│ │   ] │',
  ].join('\n'))
  const { controller, keys } = await fakePermission(pane)
  const requests = async () => (await mcpRequests()).map((value) => ({ ...value, args: { items: [{ a: 1 }, { b: 2 }, { c: 3 }] } }))
  const request = await controller.pendingPermission('fixture', requests)
  expect(request).toMatchObject({ kind: 'mcp', answerInTerminal: true, options: [] })
  await expect(controller.replyPermission('fixture', request!, 'terminal:stop', requests)).rejects.toThrow(/terminal/u)
  expect(await keys()).toEqual([])
})

it.each(['terminal:allow', 'terminal:stop'])('does not send %s if the pane changes during the event read', async (option) => {
  const { controller, setPane, keys } = await fakePermission(mcpPermissionPane())
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  await expect(controller.replyPermission('fixture', request!, option, async () => {
    await setPane(mcpPermissionPane(3, 2, 'other'))
    return mcpRequests()
  })).rejects.toThrow(/no longer active/u)
  expect(await keys()).toEqual([])
})

it('does not send permission keys when the pane is in tmux copy mode', async () => {
  const { controller, keys } = await fakePermission(mcpPermissionPane())
  const request = await controller.pendingPermission('fixture', mcpRequests)
  expect(request).toBeDefined()
  vi.stubEnv('FAKE_COPY_MODE', '1')
  await expect(controller.pendingPermission('fixture', mcpRequests)).resolves.toBeUndefined()
  await expect(controller.replyPermission('fixture', request!, 'terminal:stop', mcpRequests)).rejects.toThrow()
  expect(await keys()).toEqual([])
  vi.stubEnv('FAKE_COPY_MODE', '0')
  vi.stubEnv('FAKE_MODE_AT_SEND', '1')
  await expect(controller.replyPermission('fixture', request!, 'terminal:allow', mcpRequests)).rejects.toThrow(/copy mode/u)
  expect(await keys()).toEqual([])
})

it('reports an unverified MCP Stop without sending generic Escape', async () => {
  const { controller, keys } = await fakePermission(mcpPermissionPane())
  await expect(controller.cancel('fixture')).rejects.toThrow(/terminal/u)
  expect(await keys()).toEqual([])
})

it('does not ignore significant spaces when an MCP argument string wraps', async () => {
  const pane = mcpPermissionPane(3, 1, 'a b')
    .replace('"a b"', '"a │ │\n│ │ b"')
  const { controller } = await fakePermission(pane)
  await expect(controller.pendingPermission('fixture', async () =>
    (await mcpRequests()).map((value) => ({ ...value, args: { repository: 'a  b' } })),
  )).resolves.toBeUndefined()
})

it('matches hard-wrapped tool and server names to the structured request', async () => {
  const pane = mcpPermissionPane(3, 1, 'example', { tool: 'ListBranches', server: 'RepoSource' })
    .replaceAll('ListBranches', 'List │\n│ Branches')
    .replaceAll('RepoSource', 'Repo │\n│ Source')
  const { controller } = await fakePermission(pane)
  await expect(controller.pendingPermission('fixture', async () =>
    (await mcpRequests()).map((value) => ({ ...value, toolTitle: 'ListBranches', serverDisplayName: 'RepoSource' })),
  )).resolves.toMatchObject({ title: 'Use ListBranches from RepoSource' })
})

it('does not relabel an unchanged MCP frame across events until it sees the composer', async () => {
  const pane = mcpPermissionPane()
  const { controller, setPane } = await fakePermission(pane)
  const prior = await controller.pendingPermission('fixture', mcpRequests)
  expect(prior).toBeDefined()
  const successor = async () => (await mcpRequests()).map((request) => ({ ...request, requestId: 'next-turn' }))
  await expect(controller.pendingPermission('fixture', successor)).resolves.toBeUndefined()
  await setPane(readyComposer())
  await expect(controller.pendingPermission('fixture', successor)).resolves.toBeUndefined()
  await setPane(pane)
  const next = await controller.pendingPermission('fixture', successor)
  expect(next).toBeDefined()
  expect(next?.requestId).not.toBe(prior?.requestId)
})

it('allows a repeated MCP request after a different verified dialog, but not after an unseen identical request', async () => {
  const [first] = await mcpRequests()
  const other = { ...first, requestId: 'other', args: { repository: 'other' } }
  const repeat = { ...first, requestId: 'repeat' }
  const { controller, setPane } = await fakePermission(mcpPermissionPane())
  const original = await controller.pendingPermission('fixture', async () => [first])
  expect(original).toBeDefined()

  await setPane(mcpPermissionPane(3, 1, 'other'))
  await expect(controller.pendingPermission('fixture', async () => [other, { ...first, completed: true }]))
    .resolves.toMatchObject({ kind: 'mcp' })

  await setPane(mcpPermissionPane())
  const unseen = { ...first, requestId: 'unseen', completed: true }
  const completed = [{ ...other, completed: true }, { ...first, completed: true }]
  await expect(controller.pendingPermission('fixture', async () => [repeat, unseen, ...completed])).resolves.toBeUndefined()
  await expect(controller.pendingPermission('fixture', async () => [repeat, ...completed, unseen])).resolves.toBeUndefined()
  const visible = await controller.pendingPermission('fixture', async () => [repeat, ...completed])
  expect(visible).toBeDefined()
  expect(visible?.requestId).not.toBe(original?.requestId)
})

it.each(['same', 'different arguments', 'new provider request', 'gone', 'moved pane'] as const)(
  'sends Escape for MCP Stop only when the pane and live request still match (%s)', async (change) => {
    const { controller, setPane, keys, owner } = await fakePermission(mcpPermissionPane())
    const request = await controller.pendingPermission('fixture', mcpRequests)
    expect(request).toBeDefined()
    if (change === 'different arguments') await setPane(mcpPermissionPane(3, 1, 'other'))
    if (change === 'gone') await setPane(readyComposer())
    if (change === 'moved pane') owner.mockResolvedValueOnce({ pid: 123, rootPid: 42, target: tmuxTarget('%2', 'managed-test') })
    const readRequests = change === 'new provider request'
      ? async () => (await mcpRequests()).map((value) => ({ ...value, requestId: 'replacement' }))
      : mcpRequests
    const stop = controller.replyPermission('fixture', request!, 'terminal:stop', readRequests)
    if (change === 'same') await expect(stop).resolves.toEqual({ providerRequestId: 'native-request' })
    else await expect(stop).rejects.toThrow(/no longer active/u)
    expect(await keys()).toEqual(change === 'same' ? [['Escape']] : [])
  },
)

it.each([
  'clipped and replaced', 'fenced Stop', 'provider acknowledgment', 'no acknowledgment',
  'aborted without acknowledgment', 'projection raced', 'log error after acknowledgment',
  'projected successor before log error', 'projected successor evicted before log error',
  'shell successor projected during cleanup', 'same-ID control changes',
  'confirmed reply store failure', 'poll raced with a reply', 'fenced Stop ended the turn',
  'tmux timed out after Escape', 'successor ended during cleanup', 'fenced Stop joins an awaiting Escape',
  'continuation read sees newer successor', 'background agent outlives the foreground turn',
  'reply arrives during poll persistence', 'held card Stop', 'card Stop without hold', 'held Stop without acknowledgment',
  'held Stop after an unconfirmed Allow', 'second held Stop while the first is refused',
  'held card Stop ended the turn', 'card Stop ended the turn', 'Allow ended the turn',
] as const)('handles MCP event and card lifecycle (%s)', async (scenario) => {
  const { controller, keys, setPane } = await fakePermission(readyComposer())
  const root = roots.at(-1)!
  const sessionId = randomUUID()
  const timestamp = new Date().toISOString()
  const events: SessionEvent[] = []
  const backgroundContinues = scenario === 'background agent outlives the foreground turn'
  if (backgroundContinues) {
    events.push({
      type: 'subagent.started', id: 'background-start', parentId: null, agentId: 'fixture-agent',
      timestamp: new Date(Date.now() - 1_000).toISOString(),
      data: {
        toolCallId: 'fixture-task', agentName: 'explore', agentDisplayName: 'Fixture agent',
        agentDescription: 'Inspect fixture files', executionMode: 'background',
      },
    })
  }
  const client: CopilotClientLike = {
    start: async () => {}, stop: async () => [],
    listSessions: async () => [], deleteSession: async () => {},
    createSession: async () => { throw new Error('SDK session was created') },
    resumeSession: async () => { throw new Error('SDK session was resumed') },
    rpc: {
      commands: { list: async () => ({ commands: [] }) },
      models: { list: async () => ({ models: [{ id: 'fixture', name: 'Fixture', capabilities: {} }] }) },
    },
  }
  const [native] = await mcpRequests()
  const service = new AgentService(
    new SessionStore(path.join(root, 'state')), client,
    async () => [{ id: sessionId, cwd: root, updatedAt: timestamp, title: 'Review branches' }],
    async () => {}, async () => events, async () => String(events.length), controller,
    async () => undefined, async () => undefined,
  )
  try {
    await service.start()
    // These races drive each refresh explicitly; a timer must not consume
    // the staged journal read or join the re-entrant refresh.
    clearInterval(service['transcriptTimer'])
    clearInterval(service['transcriptWakeTimer'])
    events.push({
      type: 'permission.requested', id: 'opened', parentId: null, timestamp,
      data: { requestId: native.requestId, permissionRequest: { ...native, kind: 'mcp', readOnly: true } },
    })
    await setPane(mcpPermissionPane(3, 1, 'stale-repo'))
    await service.refreshTranscripts()
    expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
    await setPane(mcpPermissionPane())
    await vi.waitFor(async () => {
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)).toMatchObject({
        status: 'waiting', pendingPermission: { kind: 'mcp', title: 'Use List branches from Source Control' },
      })
    }, { timeout: 4_000, interval: 200 })
    if (scenario === 'reply arrives during poll persistence') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const enter = vi.spyOn(controller, 'replyPermission')
      let writing = false
      let commit = () => {}
      const diskWrite = new Promise<void>((resolve) => { commit = resolve })
      persistence.beforeRename = async (destination) => {
        if (destination !== path.join(root, 'state', 'state.json')) return
        persistence.beforeRename = undefined
        writing = true
        await diskWrite
      }
      await setPane(mcpPermissionPane().replace('· esc to cancel', ''))
      const poll = service.refreshTranscripts()
      let reply: Promise<unknown> | undefined
      try {
        await vi.waitFor(() => expect(writing).toBe(true))
        expect(service.getSession(sessionId)?.pendingPermission?.requestId).toBe(requestId)
        await setPane(mcpPermissionPane())
        reply = service.replyPermission(sessionId, requestId, 'terminal:allow').catch((error: unknown) => error)
        expect(enter).not.toHaveBeenCalled()
        commit()
        await poll
        expect(await reply).toMatchObject({ message: 'Permission request is no longer pending', statusCode: 409 })
        expect(await keys()).toEqual([])
      } finally {
        commit()
        await Promise.allSettled([poll, reply])
      }
      return
    }
    if (scenario === 'same-ID control changes') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const pane = mcpPermissionPane()
      const duplicate = pane.split('\n').find((row) => row.includes('"repository"'))!
      await setPane(`${duplicate}\n${pane}`)
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)?.pendingPermission).toMatchObject({
        requestId, answerInTerminal: true, options: [],
      })
      await setPane(pane)
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)?.pendingPermission).toMatchObject({
        requestId, options: expect.arrayContaining([expect.objectContaining({ optionId: 'terminal:allow' })]),
      })
      expect(service.getSession(sessionId)?.pendingPermission?.answerInTerminal).toBeUndefined()
      expect(await keys()).toEqual([])
      return
    }
    if (scenario === 'confirmed reply store failure' || scenario === 'poll raced with a reply' ||
        scenario === 'tmux timed out after Escape') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const ack = (kind: 'approved' | 'cancelled') => {
        events.push({
          type: 'permission.completed', id: 'acked', parentId: 'opened', timestamp: new Date().toISOString(),
          data: { requestId: native.requestId, result: { kind } },
        })
      }
      if (scenario === 'confirmed reply store failure') {
        vi.spyOn(service.store, 'clearPendingRequest').mockRejectedValueOnce(new Error('Synthetic state write failure'))
        const reply = service.replyPermission(sessionId, requestId, 'terminal:allow').catch((error: unknown) => error)
        await vi.waitFor(async () => expect(await keys()).toEqual([['Enter']]))
        ack('approved')
        expect(await reply).toMatchObject({ message: 'Synthetic state write failure' })
      } else if (scenario === 'poll raced with a reply') {
        let reply: Promise<unknown> | undefined
        const originalUpdate = service.store.updateIf.bind(service.store)
        vi.spyOn(service.store, 'updateIf').mockImplementationOnce(async (id, mutation) => {
          await setPane(mcpPermissionPane())
          reply = service.replyPermission(sessionId, requestId, 'terminal:allow').catch((error: unknown) => error)
          await vi.waitFor(async () => expect(await keys()).toEqual([['Enter']]))
          return originalUpdate(id, mutation)
        })
        await setPane(mcpPermissionPane().replace('· esc to cancel', ''))
        try {
          await service.refreshTranscripts()
          expect(reply).toBeDefined()
          expect(service.getSession(sessionId)?.pendingPermission?.requestId).toBe(requestId)
        } finally {
          ack('approved')
          await reply
        }
      } else {
        vi.stubEnv('FAKE_TIMEOUT_AFTER_KEY', '1')
        await expect(service.replyPermission(sessionId, requestId, 'terminal:stop')).rejects.toThrow()
        vi.stubEnv('FAKE_TIMEOUT_AFTER_KEY', undefined)
        await expect(service.replyPermission(sessionId, requestId, 'terminal:stop')).rejects.toThrow(/already awaiting/u)
        ack('cancelled')
      }
      // The manual refresh may join a pass already holding the in-flight card.
      await vi.waitFor(async () => {
        await service.refreshTranscripts()
        expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
      })
      expect(await keys()).toEqual([[scenario === 'tmux timed out after Escape' ? 'Escape' : 'Enter']])
      return
    }
    if (scenario === 'fenced Stop joins an awaiting Escape') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const escape = service.replyPermission(sessionId, requestId, 'terminal:stop').catch((error: unknown) => error)
      try {
        await vi.waitFor(async () => expect(await keys()).toEqual([['Escape']]))
        const stopping = service.cancelWithAck(sessionId, 3_000)
        await vi.waitFor(() => expect(service.getSession(sessionId)?.launchStopping).toBe(true))
        await setPane(readyComposer())
        events.push({
          type: 'assistant.turn_end', id: 'stopped', parentId: 'opened', timestamp: new Date().toISOString(),
          data: { turnId: 'fixture-turn' },
        })
        await expect(stopping).resolves.toMatchObject({ outcome: 'stopped' })
        expect(await keys()).toEqual([['Escape']])
      } finally {
        await escape
      }
      return
    }
    // The card's Stop is its reply; asked to hold, it holds the queue once its key went out (#1170).
    // An older node drops `hold`: that card is stopped and nothing is held, as on main.
    if (scenario === 'held card Stop' || scenario === 'card Stop without hold') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      await service.store.update(sessionId, (session) => {
        session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic waiting message', createdAt: new Date().toISOString() }]
      })
      const hold = scenario === 'held card Stop'
      const reply = hold
        ? service.replyPermission(sessionId, requestId, 'terminal:stop', { hold: true })
        : service.replyPermission(sessionId, requestId, 'terminal:stop')
      await vi.waitFor(async () => expect(await keys()).toEqual([['Escape']]))
      events.push({
        type: 'permission.completed', id: 'acked', parentId: 'opened', timestamp: new Date().toISOString(),
        data: { requestId: native.requestId, result: { kind: 'cancelled' } },
      })
      await setPane(readyComposer())
      await service.refreshTranscripts()
      await reply
      expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([hold
        ? expect.objectContaining({ id: 'waiting', stoppedAt: expect.any(String) })
        : expect.not.objectContaining({ stoppedAt: expect.anything() })])
      expect(await keys()).toEqual([['Escape']])
      return
    }
    // The card's Stop holds the queue once its key went out, confirmed or not (#1170).
    if (scenario === 'held Stop without acknowledgment' || scenario === 'held Stop after an unconfirmed Allow') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      await service.store.update(sessionId, (session) => {
        session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic waiting message', createdAt: new Date().toISOString() }]
      })
      const allowFirst = scenario === 'held Stop after an unconfirmed Allow'
      if (allowFirst) {
        await expect(service.replyPermission(sessionId, requestId, 'terminal:allow')).rejects.toThrow(/has not confirmed/u)
      }
      await expect(service.replyPermission(sessionId, requestId, 'terminal:stop', { hold: true }))
        .rejects.toThrow(allowFirst ? /already awaiting/u : /has not confirmed/u)
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([allowFirst
        ? expect.not.objectContaining({ stoppedAt: expect.anything() })
        : expect.objectContaining({ id: 'waiting', stoppedAt: expect.any(String) })])
      expect(await keys()).toEqual([[allowFirst ? 'Enter' : 'Escape']])
      return
    }
    // The turn ends without Copilot confirming the card's answer: a Stop did its job, as the
    // composer's Stop counts it, and holds if asked; an Allow keeps the error (#1189).
    if (scenario === 'held card Stop ended the turn' || scenario === 'card Stop ended the turn' ||
        scenario === 'Allow ended the turn') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      await service.store.update(sessionId, (session) => {
        session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic waiting message', createdAt: new Date().toISOString() }]
      })
      const allow = scenario === 'Allow ended the turn'
      const hold = scenario === 'held card Stop ended the turn'
      const reply = (allow
        ? service.replyPermission(sessionId, requestId, 'terminal:allow')
        : service.replyPermission(sessionId, requestId, 'terminal:stop', { hold }))
        .catch((error: unknown) => error)
      const key = allow ? 'Enter' : 'Escape'
      await vi.waitFor(async () => expect(await keys()).toEqual([[key]]), { timeout: 10_000 })
      await setPane(readyComposer())
      events.push({
        type: 'assistant.turn_end', id: 'stopped', parentId: events.at(-1)!.id, timestamp: new Date().toISOString(),
        data: { turnId: 'fixture-turn' },
      })
      const answered = await reply
      if (allow) {
        expect(answered).toMatchObject({
          message: 'Copilot ended the turn without confirming the permission response.', statusCode: 409,
        })
      } else {
        expect(answered).not.toBeInstanceOf(Error)
        expect(answered).toMatchObject({ id: sessionId })
        expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
      }
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([hold
        ? expect.objectContaining({ id: 'waiting', stoppedAt: expect.any(String) })
        : expect.not.objectContaining({ stoppedAt: expect.anything() })])
      expect(await keys()).toEqual([[key]])
      return
    }
    // A second Stop on the same card does not count the first one's answer as its own.
    if (scenario === 'second held Stop while the first is refused') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      await service.store.update(sessionId, (session) => {
        session.queuedPrompts = [{ id: 'waiting', content: 'Synthetic waiting message', createdAt: new Date().toISOString() }]
      })
      let refuse!: () => void
      const refused = new Promise<void>((resolve) => { refuse = resolve })
      vi.spyOn(controller, 'replyPermission').mockImplementationOnce(async () => {
        await refused
        throw new Error('Synthetic key failure')
      })
      const first = service.replyPermission(sessionId, requestId, 'terminal:stop', { hold: true }).catch((error: unknown) => error)
      await vi.waitFor(() => expect(service['answeredTerminalPermissions'].get(sessionId)?.requestId).toBe(requestId))
      await expect(service.replyPermission(sessionId, requestId, 'terminal:stop', { hold: true })).rejects.toThrow(/already awaiting/u)
      refuse()
      expect(await first).toMatchObject({ message: 'Synthetic key failure' })
      expect(service.getSession(sessionId)?.queuedPrompts).toEqual([
        expect.not.objectContaining({ stoppedAt: expect.anything() }),
      ])
      expect(await keys()).toEqual([])
      return
    }
    if (scenario !== 'clipped and replaced' && scenario !== 'fenced Stop' && scenario !== 'fenced Stop ended the turn') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const noAck = scenario === 'no acknowledgment' || scenario === 'aborted without acknowledgment'
      const option = noAck ? 'terminal:stop' : 'terminal:allow'
      let completed = false
      const reply = service.replyPermission(sessionId, requestId, option).finally(() => { completed = true })
      const observedReply = reply.catch((error: unknown) => error)
      try {
        await vi.waitFor(async () => expect(await keys()).toEqual([[option === 'terminal:stop' ? 'Escape' : 'Enter']]))
        await expect(service.replyPermission(sessionId, requestId, option)).rejects.toThrow(/already awaiting/u)
        if (noAck) {
          expect(await observedReply).toMatchObject({ message: expect.stringContaining('has not confirmed') })
          await service.refreshTranscripts()
          expect(service.getSession(sessionId)?.pendingPermission?.requestId).toBe(requestId)
          await expect(service.replyPermission(sessionId, requestId, option)).rejects.toThrow(/already awaiting/u)
          expect(await keys()).toEqual([['Escape']])
          if (scenario === 'aborted without acknowledgment') {
            events.push({
              type: 'abort', id: 'aborted', parentId: 'opened', timestamp: new Date().toISOString(),
              data: { reason: 'user_initiated' },
            })
            await setPane(readyComposer())
            await service.refreshTranscripts()
            expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
            expect(service.getSession(sessionId)?.status).toBe('idle')
            await expect(service.replyPermission(sessionId, requestId, option)).rejects.toThrow(/no longer pending/u)
            expect(await keys()).toEqual([['Escape']])
            return
          }
          events.push({
            type: 'permission.completed', id: 'acked-late', parentId: 'opened', timestamp: new Date().toISOString(),
            data: { requestId: native.requestId, result: { kind: 'cancelled' } },
          }, {
            type: 'permission.requested', id: 'next', parentId: 'acked-late', timestamp: new Date().toISOString(),
            data: { requestId: 'next-request', permissionRequest: { ...native, kind: 'mcp', readOnly: true } },
          })
          await setPane(mcpPermissionPane().replace('· esc to cancel', ''))
          await service.refreshTranscripts()
          expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
          expect(service.getSession(sessionId)?.status).toBe('waiting')
          return
        }
        await setPane(readyComposer())
        await service.refreshTranscripts()
        expect(completed).toBe(false)
        expect(service.getSession(sessionId)?.pendingPermission?.requestId).toBe(requestId)
        events.push({
          type: 'permission.completed', id: 'unrelated', parentId: 'opened', timestamp: new Date().toISOString(),
          data: { requestId: 'other-request', result: { kind: 'approved' } },
        })
        await service.refreshTranscripts()
        expect(completed).toBe(false)
        const preprojected = scenario === 'projected successor before log error' ||
          scenario === 'projected successor evicted before log error'
        const shellSuccessor = scenario === 'shell successor projected during cleanup'
        const endedSuccessor = scenario === 'successor ended during cleanup'
        const newerRead = scenario === 'continuation read sees newer successor'
        if (scenario === 'projection raced' || scenario === 'log error after acknowledgment' || preprojected ||
            shellSuccessor || endedSuccessor || newerRead) {
          let reads = 0
          let successorProjected = false
          const nextRequest: SessionEvent = {
            type: 'permission.requested', id: 'next', parentId: 'acked', timestamp: new Date().toISOString(),
            data: {
              requestId: 'next-request',
              permissionRequest: shellSuccessor ? {
                kind: 'shell', commands: [], fullCommandText: 'printf fixture', intention: 'Print fixture',
                hasWriteFileRedirection: false, possiblePaths: [], possibleUrls: [], canOfferSessionApproval: false,
              } : { ...native, kind: 'mcp', readOnly: true },
            },
          }
          Object.assign(service, {
            sessionEventReader: async () => {
              const snapshot = events.slice()
              if (preprojected && snapshot.at(-1)?.id === 'acked') {
                events.push(nextRequest)
                await service.refreshTranscripts()
                if (scenario === 'projected successor evicted before log error') {
                  const projections = Reflect.get(service, 'eventProjections') as Map<string, unknown>
                  projections.delete(sessionId)
                }
                successorProjected = true
                return snapshot
              }
              if (successorProjected) throw new Error('Temporary read failure after projecting successor')
              if (endedSuccessor && snapshot.at(-1)?.id === 'next' && ++reads === 2) {
                events.push({
                  type: 'permission.completed', id: 'next-acked', parentId: 'next', timestamp: new Date().toISOString(),
                  data: { requestId: 'next-request', result: { kind: 'approved' } },
                }, {
                  type: 'assistant.turn_end', id: 'ended', parentId: 'next-acked', timestamp: new Date().toISOString(),
                  data: { turnId: 'fixture-turn' },
                })
                await service.refreshTranscripts()
              }
              if (snapshot.at(-1)?.id === 'acked' && ++reads === 2) {
                if (scenario === 'log error after acknowledgment') throw new Error('Temporary read failure')
                if (newerRead) {
                  await service.refreshTranscripts()
                  events.push(nextRequest)
                  return events.slice()
                }
                events.push(nextRequest)
                await service.refreshTranscripts()
              }
              return snapshot
            },
          })
          await setPane(mcpPermissionPane().replace('· esc to cancel', ''))
        }
        events.push({
          type: 'permission.completed', id: 'acked', parentId: 'unrelated', timestamp: new Date().toISOString(),
          data: { requestId: native.requestId, result: { kind: 'approved' } },
        })
        if (endedSuccessor) {
          events.push({
            type: 'permission.requested', id: 'next', parentId: 'acked', timestamp: new Date().toISOString(),
            data: { requestId: 'next-request', permissionRequest: { ...native, kind: 'mcp', readOnly: true } },
          })
        }
        if (backgroundContinues) {
          let projected = false
          Object.assign(service, {
            sessionEventReader: async () => {
              const snapshot = events.slice()
              if (!projected && snapshot.at(-1)?.id === 'foreground-ended') {
                projected = true
                await service.refreshTranscripts()
              }
              return snapshot
            },
          })
          events.push({
            type: 'assistant.turn_end', id: 'foreground-ended', parentId: 'acked', timestamp: new Date().toISOString(),
            data: { turnId: 'fixture-turn' },
          })
        }
        const answered = await reply
        expect(answered.pendingPermission).toBeUndefined()
        if (backgroundContinues) {
          expect(answered.status).toBe('running')
          expect(await keys()).toEqual([['Enter']])
          return
        }
        if (endedSuccessor) {
          expect(answered.status).toBe('idle')
          return
        }
        if (scenario === 'projection raced' || scenario === 'log error after acknowledgment' || preprojected ||
            shellSuccessor || newerRead) {
          expect(answered.status).toBe(scenario === 'log error after acknowledgment' ? 'running' : 'waiting')
          return
        }
        expect(answered.status).not.toBe('waiting')
        events.push({
          type: 'permission.requested', id: 'next', parentId: 'acked', timestamp: new Date().toISOString(),
          data: { requestId: 'next-request', permissionRequest: { ...native, kind: 'mcp', readOnly: true } },
        })
        await setPane(mcpPermissionPane())
        await vi.waitFor(async () => {
          await service.refreshTranscripts()
          expect(service.getSession(sessionId)?.pendingPermission?.kind).toBe('mcp')
        }, { timeout: 4_000, interval: 200 })
      } finally {
        await observedReply
      }
      return
    }
    if (scenario === 'fenced Stop' || scenario === 'fenced Stop ended the turn') {
      const requestId = service.getSession(sessionId)!.pendingPermission!.requestId
      const background = vi.spyOn(service, 'listBackgroundTasks')
      const stopping = service.cancelWithAck(sessionId, 3_000)
      await vi.waitFor(() => expect(service.getSession(sessionId)?.launchStopping).toBe(true))
      await expect(service.replyPermission(sessionId, requestId, 'terminal:allow')).rejects.toThrow(/stopping/u)
      await vi.waitFor(async () => expect(await keys()).toEqual([['Escape']]))
      await setPane(readyComposer())
      if (scenario === 'fenced Stop') {
        events.push({
          type: 'permission.completed', id: 'acked-stop', parentId: 'opened', timestamp: new Date().toISOString(),
          data: { requestId: native.requestId, result: { kind: 'cancelled' } },
        })
      }
      events.push({
        type: 'assistant.turn_end', id: 'stopped', parentId: events.at(-1)!.id, timestamp: new Date().toISOString(),
        data: { turnId: 'fixture-turn' },
      })
      await expect(stopping).resolves.toMatchObject({ outcome: 'stopped' })
      expect(background).toHaveBeenCalledWith(sessionId, { forRuntimeAction: true })
      expect(await keys()).toEqual([['Escape']])
      return
    }
    await setPane(mcpPermissionPane().replace('· esc to cancel', ''))
    await service.refreshTranscripts()
    expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
    expect(service.getSession(sessionId)?.status).toBe('waiting')
    await setPane(mcpPermissionPane())
    await vi.waitFor(async () => {
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)?.pendingPermission?.kind).toBe('mcp')
    }, { timeout: 4_000, interval: 200 })
    events.push({
      type: 'permission.completed', id: 'completed', parentId: 'opened', timestamp,
      data: { requestId: native.requestId, result: { kind: 'approved' } },
    })
    await expect(service.cancel(sessionId)).rejects.toThrow(/no longer active/u)
    await service.refreshTranscripts()
    expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
    expect(service.getSession(sessionId)?.status).not.toBe('waiting')
    events.push({
      type: 'permission.requested', id: 'next', parentId: 'completed', timestamp,
      data: { requestId: 'next-request', permissionRequest: { ...native, kind: 'mcp', readOnly: true } },
    })
    await vi.waitFor(async () => {
      await service.refreshTranscripts()
      expect(service.getSession(sessionId)?.status).toBe('waiting')
    })
    // The old pane is still painted; let the discovery throttle lapse as well.
    await new Promise((resolve) => setTimeout(resolve, 2_100))
    await service.refreshTranscripts()
    expect(service.getSession(sessionId)?.pendingPermission).toBeUndefined()
    expect(await keys()).toEqual([])
  } finally {
    await service.stop()
  }
})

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
