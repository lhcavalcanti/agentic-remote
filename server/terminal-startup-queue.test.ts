import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentService, type CopilotClientLike, type CopilotSessionLike } from './agent-service.js'
import { findActiveCopilotSessions } from './active-sessions.js'
import { forgetSessionEvents, readSessionEvents, sessionEventLogVersion } from './event-log.js'
import { SessionStore } from './session-store.js'
import { composerHoldsText, isTerminalAgentWorking, isTerminalOverlay, TmuxTerminalSessionController } from './terminal-session.js'
import { createIsolatedTmuxRoot, eventually, readAfterPaneInput, stopIsolatedTmuxServer, waitForProcessCommand } from './tmux-test-helpers.js'

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, writeFile: vi.fn(fs.writeFile) }
})
const disk = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')
const exec = promisify(execFile)
const services: AgentService[] = []
const releases: Array<() => void> = []
let root = ''
const fixtureReadinessTimeout = 20_000
// Includes retry backoff and the controller's stable-composer window.
const deliveryTimeout = 25_000
const retryReadinessTimeout = 6_000
const discoveryReadinessTimeout = 16_000

function gate() {
  let finish = () => {}
  const promise = new Promise<void>((resolve) => { finish = resolve })
  releases.push(finish)
  return { promise, finish }
}

function client(): CopilotClientLike {
  const session = (sessionId: string): CopilotSessionLike => ({
    sessionId, on: () => () => {}, getEvents: async () => [],
    abort: async () => {}, disconnect: vi.fn(async () => {}),
    sendAndWait: vi.fn(async () => { throw new Error('Native work must never use the SDK') }),
    rpc: {
      commands: {
        list: async () => ({ commands: [{
          name: 'usage', description: 'Synthetic usage', kind: 'builtin', allowDuringAgentExecution: true,
        }] }),
        invoke: vi.fn(), enqueue: vi.fn(),
      },
      model: {
        getCurrent: async () => ({ modelId: 'synthetic' }),
        switchTo: async () => ({ modelId: 'synthetic' }),
      },
      name: { set: async () => {} }, mode: { set: async () => ({ status: 'applied', modelChanged: false }) },
    },
  })
  return {
    start: vi.fn(async () => {}), stop: vi.fn(async () => []),
    createSession: vi.fn(async (config) => session(config.sessionId || randomUUID())),
    resumeSession: vi.fn(async () => { throw new Error('Native sessions must not be resumed through the SDK') }),
    listSessions: vi.fn(async () => []), deleteSession: vi.fn(async () => {}),
    rpc: {
      models: { list: async () => ({ models: [] }) },
      commands: { list: async () => ({ commands: [] }) },
    },
  }
}

async function fixture() {
  const id = randomUUID()
  const workspace = path.join(root, 'workspace')
  const stateDirectory = path.join(root, 'state')
  const copilotHome = path.join(root, 'copilot')
  const receiptFile = path.join(root, 'native-receipt.json')
  const controlFile = path.join(root, 'native-control.json')
  const submitHoldFile = path.join(root, 'native-submit-held')
  const executable = path.join(workspace, 'copilot-startup-fixture.mjs')
  await mkdir(workspace)
  vi.stubEnv('COPILOT_HOME', copilotHome)
  await writeFile(executable, `
import { writeFileSync, renameSync, existsSync, readFileSync } from 'node:fs'
const file = ${JSON.stringify(receiptFile)}
const controlFile = ${JSON.stringify(controlFile)}
const submitHoldFile = ${JSON.stringify(submitHoldFile)}
const state = { pid: process.pid, pastes: [], submits: [], working: false, mode: 'idle', control: 0, checkpoints: 0 }
let input = '', draft, response = 'Synthetic native startup fixture'
function save() {
  writeFileSync(file + '.tmp', JSON.stringify(state))
  renameSync(file + '.tmp', file)
}
function draw() {
  let screen
  if (state.mode === 'overlay') {
    screen = 'Select a session\\r\\n- session one\\r\\n\\u2191/\\u2193 to navigate \\u00b7 enter to select \\u00b7 esc to cancel'
  } else if (state.mode === 'waiting') {
    screen = 'Waiting for background shells.\\r\\nBackground shell still running'
  } else {
    screen = [
      response, '\\u257b\\u2584\\u2584\\u2584\\u2584\\u2584',
      '\\u2503 ' + (draft || ''), '\\u2579\\u2580\\u2580\\u2580\\u2580\\u2580',
      state.working ? 'Working - esc interrupt' : ' / commands',
    ].join('\\r\\n')
  }
  process.stdout.write('\\x1b[2J\\x1b[H' + screen + '\\x1b]2;startup-fixture-' + state.control + '\\x07')
}
function submit() {
  if (draft === undefined || !/[\\r\\x11]/.test(input) || existsSync(submitHoldFile)) return false
  const content = draft
  state.submits.push(content)
  draft = undefined; input = ''
  state.working = !content.startsWith('/usage')
  response = 'Synthetic response ' + state.submits.length
  return true
}
process.stdin.setRawMode(true)
process.stdin.resume()
process.stdout.write('\\x1b[?2004h')
process.stdin.on('data', (data) => {
  input += data.toString().replaceAll('\\x1d', () => { state.checkpoints += 1; return '' })
  let repaint = false
  const end = input.indexOf('\\x1b[201~')
  if (draft === undefined && end >= 0) {
    draft = input.slice(input.indexOf('\\x1b[200~') + 6, end)
    input = input.slice(end + 6)
    state.pastes.push(draft)
    repaint = true
  }
  if (submit()) repaint = true
  save()
  if (repaint) draw()
})
setInterval(() => {
  if (submit()) { save(); draw() }
  if (!existsSync(controlFile)) return
  const control = JSON.parse(readFileSync(controlFile, 'utf8'))
  if (control.sequence <= state.control) return
  state.control = control.sequence
  state.mode = control.mode
  state.working = control.mode === 'busy'
  draft = control.mode === 'draft' ? 'Unsent native draft' : undefined
  input = ''
  draw(); save()
}, 20)
draw(); save()
`)
  const name = `startup-${randomUUID().slice(0, 8)}`
  await exec('tmux', ['new-session', '-d', '-s', name, process.execPath, executable, '--session-id', id])
  const pid = Number((await exec('tmux', ['display-message', '-p', '-t', name, '#{pane_pid}'])).stdout.trim())
  await waitForProcessCommand(pid, [executable])
  const receipt = async () => JSON.parse(await readFile(receiptFile, 'utf8')) as {
    pid: number; control: number; pastes: string[]; submits: string[]; checkpoints: number
  }
  const painted = async () => (await exec('tmux', ['display-message', '-p', '-t', name, '#{pane_title}'],
    { timeout: fixtureReadinessTimeout })).stdout.trim()
  await expect.poll(async () => {
    try { return (await receipt()).pid === pid ? painted() : '' }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      return ''
    }
  }, { timeout: fixtureReadinessTimeout }).toBe('startup-fixture-0')
  const directory = path.join(copilotHome, 'session-state', id)
  await mkdir(directory, { recursive: true })
  await writeFile(path.join(directory, `inuse.${pid}.lock`), `${pid}\n`)
  const eventsFile = path.join(directory, 'events.jsonl')
  await writeFile(eventsFile, JSON.stringify({
    type: 'session.idle', id: 'old-idle', parentId: null,
    timestamp: '2026-09-06T00:00:00.000Z', data: {},
  }) + '\n')
  const initial = new SessionStore(stateDirectory)
  await initial.initialize()
  await initial.create({
    id, provider: 'copilot', cwd: workspace, title: 'Native startup queue',
    updatedAt: '2026-09-06T00:00:00.000Z', status: 'idle', isOpen: true, messages: [],
  }, { backend: 'terminal', managedOpen: true })
  await initial.close()
  const connect = () => {
    const store = new SessionStore(stateDirectory)
    const terminal = new TmuxTerminalSessionController()
    const sdk = client()
    const finder = vi.fn(async () => (await findActiveCopilotSessions()).filter((session) => session.id === id))
    const service = new AgentService(
      store, sdk, finder, async () => {}, readSessionEvents, sessionEventLogVersion,
      terminal, async () => undefined, async () => undefined,
    )
    const creates = vi.spyOn(terminal, 'create')
    services.push(service)
    return { service, store, terminal, sdk, finder, creates }
  }
  let controlSequence = 0
  const seed = async (
    contents: string[],
    mutate?: (store: SessionStore) => Promise<unknown>,
  ) => {
    const store = new SessionStore(stateDirectory)
    await store.initialize()
    for (const content of contents) {
      await store.enqueuePrompt(id, {
        id: randomUUID(), content, createdAt: new Date().toISOString(),
        ...(content.startsWith('/') ? { command: true } : {}),
      })
    }
    await mutate?.(store)
    await store.close()
  }
  return {
    id, pid, connect, seed, stateDirectory, eventsFile,
    control: async (mode: 'idle' | 'busy' | 'overlay' | 'draft' | 'waiting') => {
      const sequence = ++controlSequence
      await writeFile(`${controlFile}.tmp`, JSON.stringify({ mode, sequence }))
      await rename(`${controlFile}.tmp`, controlFile)
      // The title follows the frame in the PTY and survives a delivery repaint.
      await expect.poll(async () => (await receipt()).control === sequence ? painted() : '',
        { timeout: fixtureReadinessTimeout }).toBe(`startup-fixture-${sequence}`)
    },
    holdSubmit: async () => {
      await writeFile(submitHoldFile, '')
      return () => rm(submitHoldFile)
    },
    receipt,
    receiptAfterInput: () => readAfterPaneInput(name, receipt, fixtureReadinessTimeout),
    persisted: async () => JSON.parse(await readFile(path.join(stateDirectory, 'state.json'), 'utf8')).sessions[id],
  }
}

async function drainWithCoalescedMetadata(
  native: Awaited<ReturnType<typeof fixture>>,
  runtime: ReturnType<Awaited<ReturnType<typeof fixture>>['connect']>,
  refuse: boolean,
) {
  const marker = 'Rejected coalesced metadata candidate'
  let refusals = 0
  let mutation: Promise<unknown> | undefined
  vi.mocked(writeFile).mockImplementation(async (...args) => {
    if (refuse && String(args[0]) === path.join(native.stateDirectory, 'state.json.tmp') &&
        JSON.parse(String(args[1])).sessions[native.id]?.activity === marker) {
      refusals += 1
      throw Object.assign(new Error('Coalesced metadata persistence refused'), { code: 'EACCES' })
    }
    return disk.writeFile(...args)
  })
  const read = runtime.store.readAfterWrites.bind(runtime.store)
  vi.spyOn(runtime.store, 'readAfterWrites').mockImplementationOnce((id) => {
    mutation = runtime.store.update(id, (session) => { session.activity = marker })
      .then(() => ({ committed: true }), (error: unknown) => ({ error }))
    return read(id)
  })
  await runtime.service['drainTerminalQueue'](native.id)
  expect(mutation).toBeDefined()
  expect(await mutation).toMatchObject(refuse ? { error: { code: 'EACCES' } } : { committed: true })
  expect(refusals).toBe(refuse ? 1 : 0)
}

async function acceptedStartupRecovery(
  readiness: 'ready' | 'unreadable' | 'no owner' = 'unreadable',
  prepare?: (store: SessionStore, id: string) => Promise<unknown>,
) {
  const native = await fixture()
  const accepted = 'Already accepted before restart; never resend'
  const queued = 'FIFO behind accepted recovery'
  const token = `resend:${randomUUID()}`
  await native.seed([queued], async (store) => {
    const failed = { content: accepted, failedAt: '2026-09-06T01:00:00.000Z', uncertain: true }
    await store.update(native.id, (session) => { session.failedPrompt = failed })
    await store.claimFailedPrompt(native.id, failed, accepted, token)
    await store.acceptRecoveryResend(native.id, token)
    await prepare?.(store, native.id)
  })
  const runtime = native.connect()
  const acknowledging = gate()
  const releaseAcknowledgement = gate()
  const acknowledge = runtime.store.clearFailedPrompt.bind(runtime.store)
  vi.spyOn(runtime.store, 'clearFailedPrompt').mockImplementationOnce(async (...args) => {
    acknowledging.finish()
    await releaseAcknowledgement.promise
    return acknowledge(...args)
  })
  let readable = readiness !== 'unreadable'
  const capture = runtime.terminal.capture.bind(runtime.terminal)
  const captures = vi.spyOn(runtime.terminal, 'capture').mockImplementation((...args) =>
    readable ? capture(...args) : Promise.resolve(undefined))
  if (readiness === 'no owner') {
    runtime.finder.mockResolvedValue([])
    vi.spyOn(runtime.terminal, 'has').mockResolvedValue(false)
  }
  const claims = vi.spyOn(runtime.store, 'claimTerminalQueuedPrompt')
  await runtime.service.start()
  await acknowledging.promise
  return {
    native, runtime, accepted, queued, token, claims, captures, releaseAcknowledgement,
    setReadable: () => { readable = true },
  }
}

beforeEach(async () => {
  root = await createIsolatedTmuxRoot()
  vi.stubEnv('HOME', root)
  vi.stubEnv('TMUX_TMPDIR', root)
  vi.stubEnv('TMUX', '')
  vi.mocked(writeFile).mockReset().mockImplementation(disk.writeFile)
})

afterEach(async () => {
  releases.splice(0).forEach((release) => release())
  vi.mocked(writeFile).mockImplementation(disk.writeFile)
  try {
    for (const service of services.splice(0)) await service.stop()
  } finally {
    try {
      if (root) await stopIsolatedTmuxServer(root)
    } finally {
      root = ''
      vi.restoreAllMocks()
      vi.unstubAllEnvs()
    }
  }
}, 45_000)

type NativeFixture = Awaited<ReturnType<typeof fixture>>
type NativeRuntime = ReturnType<NativeFixture['connect']>

async function expectSettledDelivery(native: NativeFixture, pastes: string[], submits = pastes) {
  await expect.poll(async () => {
    const receipt = await native.receipt()
    const { queuedPrompts, terminalQueueDispatch, failedPrompt } = await native.persisted()
    return { pastes: receipt.pastes, submits: receipt.submits, queuedPrompts, terminalQueueDispatch, failedPrompt }
  }, { timeout: deliveryTimeout }).toEqual({
    pastes, submits, queuedPrompts: [], terminalQueueDispatch: undefined, failedPrompt: undefined,
  })
}

// A live tmux session discovery recorded but the app never drove.
async function discoveredOwner() {
  const native = await fixture()
  await native.seed([], (store) => store.setOpen(native.id, false, true))
  await native.control('waiting')
  const runtime = native.connect()
  await runtime.service.start()
  expect(runtime.store.get(native.id)).toMatchObject({ isOpen: true })
  expect(runtime.store.isManagedOpen(native.id)).toBe(false)
  return { native, runtime }
}

// Holds the admitted send's queue write until it is released.
function delayQueueWrite(store: SessionStore) {
  const entered = gate()
  const release = gate()
  const landed = gate()
  const enqueue = store.enqueuePrompt.bind(store)
  vi.spyOn(store, 'enqueuePrompt').mockImplementationOnce(async (...args) => {
    entered.finish()
    await release.promise
    try {
      return await enqueue(...args)
    } finally {
      landed.finish()
    }
  })
  return { entered: entered.promise, release: release.finish, landed: landed.promise }
}

// Holds the queue write carrying `content` after it was prepared, before its
// file write and rename commit it.
function holdQueueCommit(native: NativeFixture, content: string) {
  const held = gate()
  const release = gate()
  let holding = false
  vi.mocked(writeFile).mockImplementation(async (...args) => {
    if (!holding && String(args[0]) === path.join(native.stateDirectory, 'state.json.tmp') &&
        JSON.parse(String(args[1])).sessions[native.id]?.queuedPrompts?.some(
          (prompt: { content: string }) => prompt.content === content,
        )) {
      holding = true
      held.finish()
      await release.promise
    }
    return disk.writeFile(...args)
  })
  return { held: held.promise, release: release.finish }
}

async function expectReopenAfterRediscovery(native: NativeFixture, runtime: NativeRuntime) {
  await runtime.service.refreshDiscovery()
  await Promise.all([...runtime.service['terminalQueueWakeups'].values()])
  expect(runtime.store.isManagedOpen(native.id)).toBe(false)
  expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
  expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
  expect((await native.receipt()).submits).toEqual([])
}

describe('Persisted native queue startup', () => {
  it.each([
    { kind: 'message', history: 'none' },
    { kind: 'message', history: 'older completion' },
    { kind: 'command', history: 'none' },
    { kind: 'command', history: 'older completion' },
  ])('resumes a $kind committed during stop with $history after NEW service startup', async ({ kind, history }) => {
    const native = await fixture()
    const old = native.connect()
    await old.service.start()
    expect(old.creates).not.toHaveBeenCalled()
    const content = kind === 'command' ? '/usage queued before stop' : 'Message queued before stop'
    const entered = gate()
    const release = gate()
    let held = false
    vi.mocked(writeFile).mockImplementation(async (...args) => {
      if (!held && String(args[0]) === path.join(native.stateDirectory, 'state.json.tmp') &&
          JSON.parse(String(args[1])).sessions[native.id]?.queuedPrompts?.some(
            (prompt: { content: string }) => prompt.content === content,
          )) {
        held = true
        entered.finish()
        await release.promise
      }
      return disk.writeFile(...args)
    })
    const enqueuing = kind === 'command'
      ? old.service.executeCommand(native.id, content, true)
      : old.service.sendMessage(native.id, content, true)
    await entered.promise
    const stopping = old.service.stop()
    release.finish()
    await Promise.all([enqueuing, stopping])
    const before = await native.persisted()
    expect(before.queuedPrompts.map((prompt: { content: string }) => prompt.content)).toEqual([content])
    expect((await native.receipt()).submits).toEqual([])
    const bytes = await readFile(path.join(native.stateDirectory, 'state.json'), 'utf8')
    await new Promise((resolve) => setTimeout(resolve, 80))
    expect(await readFile(path.join(native.stateDirectory, 'state.json'), 'utf8')).toBe(bytes)
    expect((await native.receipt()).pastes).toEqual([])
    if (history === 'none') await rm(native.eventsFile)
    forgetSessionEvents(native.id)
    const restarted = native.connect()
    await restarted.service.start()
    const delivered = await eventually(native.receipt, (receipt) => receipt.submits.length === 1, 2_000)
    expect(delivered.submits).toEqual([content])
    expect(delivered.pastes).toEqual([content])
    expect(delivered.pid).toBe(native.pid)
    expect(restarted.creates).not.toHaveBeenCalled()
    expect(restarted.sdk.resumeSession).not.toHaveBeenCalled()
    expect((await native.persisted()).queuedPrompts).toEqual([])
  }, 15_000)

  it.each(['none', 'older completion'])('starts canonical command-command-message FIFO once with %s', async (history) => {
    const native = await fixture()
    const contents = ['/usage first', '/usage second', 'Final native message']
    await native.seed(contents)
    if (history === 'none') await rm(native.eventsFile)
    const runtime = native.connect()
    const initialize = vi.spyOn(runtime.store, 'initialize')
    const first = runtime.service.start()
    const simultaneous = runtime.service.start()
    expect(simultaneous).toBe(first)
    await Promise.all([first, simultaneous])
    await expectSettledDelivery(native, contents)
    await runtime.service.start()
    expect(await native.receiptAfterInput()).toMatchObject({ pastes: contents, submits: contents })
    expect(initialize).toHaveBeenCalledTimes(1)
    expect(runtime.sdk.start).toHaveBeenCalledTimes(1)
    expect(runtime.creates).not.toHaveBeenCalled()
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
  }, 55_000)

  it('does not create, reopen or dispatch merely because a queue exists without a live owner', async () => {
    const native = await fixture()
    await native.seed(['Must stay queued'])
    const runtime = native.connect()
    runtime.finder.mockResolvedValue([])
    vi.spyOn(runtime.terminal, 'has').mockResolvedValue(false)
    await runtime.service.start()
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect((await native.receipt()).pastes).toEqual([])
    expect(runtime.creates).not.toHaveBeenCalled()
    expect(runtime.sdk.resumeSession).not.toHaveBeenCalled()
    expect(runtime.store.get(native.id)).toMatchObject({
      isOpen: true, status: 'error', interruption: { previousStatus: 'idle' },
    })
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
  }, 30_000)

  it('does not retain stale startup intent when a failed start is retried after closure', async () => {
    const native = await fixture()
    await native.seed(['Closed after failed startup'])
    const runtime = native.connect()
    vi.mocked(runtime.sdk.start).mockRejectedValueOnce(new Error('Provider startup refused'))
    await expect(runtime.service.start()).rejects.toThrow('Provider startup refused')
    await runtime.store.setOpen(native.id, false, true)
    await runtime.service.start()
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.sdk.start).toHaveBeenCalledTimes(2)
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 15_000)

  it.each(['closed', 'unmanaged', 'deleted', 'uncertain recovery', 'pending claim'])(
    'does not automatically dispatch an initially %s queue',
    async (state) => {
      const native = await fixture()
      await native.seed(['Protected A', 'Protected B'], async (store) => {
        if (state === 'closed') await store.setOpen(native.id, false, true)
        else if (state === 'unmanaged') {
          await store.update(native.id, (session) => {
            Object.assign(session, { managedOpen: false })
          })
        } else if (state === 'deleted') await store.remove(native.id)
        else if (state === 'uncertain recovery') {
          await store.update(native.id, (session) => {
            session.failedPrompt = { content: 'Uncertain prior work', failedAt: new Date().toISOString(), uncertain: true }
          })
        } else if (state === 'pending claim') {
          const head = store.get(native.id)!.queuedPrompts![0]
          await store.claimTerminalQueuedPrompt(native.id, head, () => true)
        }
      })
      const runtime = native.connect()
      await runtime.service.start()
      await runtime.service.start()
      await new Promise((resolve) => setTimeout(resolve, 850))
      expect((await native.receipt()).pastes).toEqual([])
      expect(runtime.creates).not.toHaveBeenCalled()
      if (state === 'deleted') expect(runtime.store.get(native.id)).toBeUndefined()
      else expect(runtime.store.get(native.id)?.queuedPrompts?.length).toBeGreaterThan(0)
    }, 15_000,
  )

  it.each(['busy', 'overlay', 'draft'] as const)('waits for a real %s native pane, then retries without an event', async (mode) => {
    const native = await fixture()
    await native.seed(['Held for native readiness'])
    await native.control(mode)
    const runtime = native.connect()
    const pane = (await runtime.terminal.capture(native.id))!
    if (mode === 'busy') expect(isTerminalAgentWorking(pane)).toBe(true)
    else if (mode === 'overlay') expect(isTerminalOverlay(pane)).toBe(true)
    else expect(composerHoldsText(pane)).toBe(true)
    await runtime.service.start()
    expect((await native.receipt()).submits).toEqual([])
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    // Only a view the reader has to close is worth telling them about.
    expect(runtime.service.getSession(native.id)?.queueState?.message).toBe(
      mode === 'overlay' ? 'Close the full-screen view in the terminal to deliver queued messages.' : undefined,
    )
    await native.control('idle')
    const delivered = await eventually(native.receipt, (receipt) => receipt.submits.length === 1, retryReadinessTimeout)
    expect(delivered.submits).toEqual(['Held for native readiness'])
    expect(runtime.creates).not.toHaveBeenCalled()
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
  }, 15_000)

  it('delivers within 5 seconds of a native prompt returning from a long wait', async () => {
    const native = await fixture()
    await native.seed(['Held through a long wait'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()
    // Each look that finds the prompt still unavailable waits longer before
    // the next, as hours of background shells would.
    for (let look = 0; look < 10; look += 1) {
      runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
      await runtime.service['drainTerminalQueue'](native.id)
    }
    expect(runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt - Date.now())
      .toBeLessThanOrEqual(5_000)
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect((await native.receipt()).submits).toEqual([])

    await native.control('idle')
    const delivered = await eventually(native.receipt, (receipt) => receipt.submits.length === 1, 5_000 + retryReadinessTimeout)
    expect(delivered.submits).toEqual(['Held through a long wait'])
  }, 20_000)

  it.each([
    ['empty', ''],
    ['unreadable', undefined],
    ['without a prompt', 'Native pane is still loading'],
  ] as const)('tells the reader once a startup pane stays %s past the grace period', async (_case, pane) => {
    const native = await fixture()
    await native.seed(['Held until the pane shows a prompt'])
    const runtime = native.connect()
    const capture = runtime.terminal.capture.bind(runtime.terminal)
    const captures = vi.spyOn(runtime.terminal, 'capture').mockResolvedValue(pane)
    runtime.service['terminalComposerUnreadableGraceMs'] = 1_500
    await runtime.service.start()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()

    await expect.poll(() => runtime.service.getSession(native.id)?.queueState?.message,
      { timeout: deliveryTimeout }).toBe(
      'Copilot\'s prompt has not appeared in the terminal. Check the terminal to deliver queued messages.',
    )
    expect((await native.receipt()).pastes).toEqual([])

    captures.mockImplementation(capture)
    await expectSettledDelivery(native, ['Held until the pane shows a prompt'])
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
  }, 75_000)

  it('tells the reader when the pane stays busy past the grace period after the log ended the turn', async () => {
    const native = await fixture()
    await native.seed(['Held behind a pane that looks busy'])
    await native.control('waiting')
    const runtime = native.connect()
    runtime.service['terminalComposerBusyGraceMs'] = 1_500
    await runtime.service.start()
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()

    await expect.poll(() => runtime.service.getSession(native.id)?.queueState?.message,
      { timeout: deliveryTimeout }).toBe(
      'Copilot\'s terminal still looks busy, though its last turn ended. Queued messages go in when its prompt returns; check the terminal if it does not.',
    )
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)

    await native.control('idle')
    await expectSettledDelivery(native, ['Held behind a pane that looks busy'])
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
  }, 75_000)

  it('requires Reopen after a waiting startup queue loses its managed owner', async () => {
    const native = await fixture()
    await native.seed(['Wait for the retained owner'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()

    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState).toMatchObject({
      state: 'waiting',
      message: expect.stringMatching(/Reopen/),
    })
    expect(runtime.service.getSession(native.id)?.queueState?.retryAt).toBeUndefined()
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
  }, 15_000)

  it('rearms a retained startup queue when discovery restores its owner', async () => {
    const native = await fixture()
    await native.seed(['Deliver after owner rediscovery'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()

    runtime.finder
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Transient rediscovery failure'))
    await runtime.service.refreshDiscovery()
    expect(runtime.store.get(native.id)?.interruption).toBeDefined()
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)

    await runtime.service.refreshDiscovery()
    expect((await native.receipt()).submits).toEqual([])

    const publishedQueueMessages: Array<string | undefined> = []
    runtime.service.on('event', (event) => {
      if (event.type === 'session.upserted' && event.session.id === native.id) {
        publishedQueueMessages.push(event.session.queueState?.message)
      }
    })
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])
    // Clients see Reopen go: the owner is back, and its shells end by themselves.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(publishedQueueMessages.length).toBeGreaterThan(0)
    expect(publishedQueueMessages.at(-1)).toBeUndefined()

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual(['Deliver after owner rediscovery'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('requires explicit Reopen when an intentionally closed queued owner is rediscovered', async () => {
    const native = await fixture()
    await native.seed(['Do not deliver without managed-open intent'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)

    await native.control('idle')
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect((await native.receipt()).submits).toEqual([])
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toHaveLength(1)

    await runtime.service.stop()
    const restarted = native.connect()
    await restarted.service.start()

    expect(restarted.store.isManagedOpen(native.id)).toBe(false)
    expect((await native.receipt()).submits).toEqual([])
    expect(restarted.service.getSession(native.id)?.interruption).toBeDefined()
    expect(restarted.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
    expect(restarted.service.getSession(native.id)?.queuedPrompts).toHaveLength(1)

    await restarted.service.activateSession(native.id)

    expect((await native.receipt()).submits).toEqual(['Do not deliver without managed-open intent'])
    expect(restarted.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('retries restoring Reopen after rediscovery persistence rejects', async () => {
    const native = await fixture()
    await native.seed(['Retry the rediscovery claim'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    const markInterrupted = runtime.store.markInterrupted.bind(runtime.store)
    const interruptionSpy = vi.spyOn(runtime.store, 'markInterrupted')
      .mockRejectedValueOnce(new Error('Synthetic persistence failure'))
      .mockImplementation(markInterrupted)
    await native.control('idle')
    await runtime.service.refreshDiscovery()
    expect(interruptionSpy).toHaveBeenCalledTimes(1)
    expect((await native.receipt()).submits).toEqual([])

    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(interruptionSpy).toHaveBeenCalledTimes(2)
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
    expect((await native.receipt()).submits).toEqual([])

    await runtime.service.activateSession(native.id)

    expect((await native.receipt()).submits).toEqual(['Retry the rediscovery claim'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('retries restoring Reopen after its discovery generation becomes stale', async () => {
    const native = await fixture()
    await native.seed(['Retry the stale rediscovery'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    const markInterrupted = runtime.store.markInterrupted.bind(runtime.store)
    const interruptionSpy = vi.spyOn(runtime.store, 'markInterrupted')
      .mockImplementationOnce(async (...args) => {
        const interrupted = await markInterrupted(...args)
        runtime.service['discoveryGeneration'] += 1
        return interrupted
      })
      .mockImplementation(markInterrupted)
    await native.control('idle')
    await runtime.service.refreshDiscovery()

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect((await native.receipt()).submits).toEqual([])

    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(interruptionSpy).toHaveBeenCalledTimes(2)
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
    expect((await native.receipt()).submits).toEqual([])

    await runtime.service.activateSession(native.id)

    expect((await native.receipt()).submits).toEqual(['Retry the stale rediscovery'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('keeps a Reopen that settles while rediscovery retains the queue', async () => {
    const native = await fixture()
    await native.seed(['Deliver after the concurrent Reopen'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)

    // The pass has decided to retain the queue; Reopen settles before it ends.
    const syncOpen = runtime.store.syncOpen.bind(runtime.store)
    vi.spyOn(runtime.store, 'syncOpen').mockImplementationOnce(async (...args) => {
      await runtime.service.activateSession(native.id)
      await new Promise((resolve) => setImmediate(resolve))
      return syncOpen(...args)
    })
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()
    // Waiting for the owner's prompt again, which shows nothing.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual(['Deliver after the concurrent Reopen'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('grants recovery to work queued to a live owner before discovery records it', async () => {
    const native = await fixture()
    await native.seed([], (store) => store.setOpen(native.id, false, true))
    await native.control('waiting')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()
    expect(runtime.store.get(native.id)).toMatchObject({ isOpen: false })
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()

    // The owner is live, but no discovery pass has recorded it yet.
    await runtime.service.sendMessage(native.id, 'Admitted to the live owner', true)
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()
    // Waiting for the owner's prompt again, which shows nothing.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual(['Admitted to the live owner'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toEqual([])
  }, 15_000)

  it('grants recovery to work admitted just before discovery retains the queue', async () => {
    const native = await fixture()
    // Queued while the owner was gone, so its record is closed and unmanaged.
    await native.seed(['Held until the owner returned'], (store) => store.setOpen(native.id, false, true))
    await native.control('waiting')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()
    expect(runtime.store.get(native.id)).toMatchObject({ isOpen: false })
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()

    // The send decides to queue; discovery then records the owner and holds
    // its queue behind Reopen before the send's admission and write land.
    const service = runtime.service as unknown as {
      shouldEnqueueTerminalPrompt(id: string): Promise<boolean>
    }
    const shouldEnqueue = service.shouldEnqueueTerminalPrompt.bind(runtime.service)
    vi.spyOn(service, 'shouldEnqueueTerminalPrompt').mockImplementationOnce(async (id) => {
      const decided = await shouldEnqueue(id)
      await runtime.service.refreshDiscovery()
      expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
      return decided
    })
    await runtime.service.sendMessage(native.id, 'Admitted to the live owner', true)
    // The write leaves the grant to the next pass that lists the owner.
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()
    // Waiting for the owner's prompt again, which shows nothing.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual(['Held until the owner returned'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts?.map((prompt) => prompt.content))
      .toEqual(['Admitted to the live owner'])
  }, 15_000)

  it.each([
    { kind: 'message' as const },
    { kind: 'command' as const },
  ])('refuses a queued $kind that discovery holds behind Reopen before it decides', async ({ kind }) => {
    const native = await fixture()
    await native.seed(['Held until the owner returned'], (store) => store.setOpen(native.id, false, true))
    await native.control('idle')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()

    // The send passed its interruption check; discovery holds the queue before
    // it decides how to deliver, so it is no longer eligible to queue.
    const service = runtime.service as unknown as {
      claimFailure(...args: unknown[]): Promise<unknown>
    }
    const claimFailure = service.claimFailure.bind(runtime.service)
    vi.spyOn(service, 'claimFailure').mockImplementationOnce(async (...args) => {
      const claim = await claimFailure(...args)
      await runtime.service.refreshDiscovery()
      expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
      return claim
    })
    const sending = kind === 'command'
      ? runtime.service.executeCommand(native.id, '/usage', true)
      : runtime.service.sendMessage(native.id, 'Sent past the hold', true)
    await expect(sending)
      .rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect((await native.receipt()).submits).toEqual([])
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect(runtime.service.getSession(native.id)?.queuedPrompts?.map((prompt) => prompt.content))
      .toEqual(['Held until the owner returned'])
  }, 15_000)

  it('holds work queued to an owner that is gone before discovery records it', async () => {
    const native = await fixture()
    await native.seed([], (store) => store.setOpen(native.id, false, true))
    await native.control('waiting')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()
    await runtime.service.sendMessage(native.id, 'Held for an explicit Reopen', true)

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    expect(runtime.service['liveTerminalAdmissions'].has(native.id)).toBe(false)
    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)
    expect((await native.receipt()).submits).toEqual([])
  }, 15_000)

  it('holds an owner discovery lost before the admitted write landed', async () => {
    const { native, runtime } = await discoveredOwner()
    const write = delayQueueWrite(runtime.store)
    const sending = runtime.service.sendMessage(native.id, 'Admitted before the owner left', true)
    await write.entered

    // A snapshot taken after the admission no longer lists the owner. The
    // write lands once the pass has recorded that, before it closes records.
    runtime.finder.mockResolvedValueOnce([])
    const syncOpen = runtime.store.syncOpen.bind(runtime.store)
    vi.spyOn(runtime.store, 'syncOpen').mockImplementationOnce(async (...args) => {
      write.release()
      await write.landed
      return syncOpen(...args)
    })
    await runtime.service.refreshDiscovery()
    await sending

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    await expectReopenAfterRediscovery(native, runtime)
  }, 15_000)

  it('holds an owner a snapshot in flight loses when the admitted write lands', async () => {
    const { native, runtime } = await discoveredOwner()
    const write = delayQueueWrite(runtime.store)
    const sending = runtime.service.sendMessage(native.id, 'Admitted before the owner left', true)
    await write.entered

    // The snapshot follows the admission; the write lands while it is in flight.
    const listing = gate()
    const lost = gate()
    runtime.finder.mockImplementationOnce(async () => {
      listing.finish()
      await lost.promise
      return []
    })
    const refreshing = runtime.service.refreshDiscovery()
    await listing.promise
    write.release()
    await write.landed
    lost.finish()
    await refreshing
    await sending

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    await expectReopenAfterRediscovery(native, runtime)
  }, 15_000)

  it('leaves the grant to discovery when a snapshot loses the owner before the admitted write commits', async () => {
    const { native, runtime } = await discoveredOwner()
    const content = 'Prepared before the owner left'
    const commit = holdQueueCommit(native, content)
    const sending = runtime.service.sendMessage(native.id, content, true)
    await commit.held

    // Prepared with no snapshot in flight; one that no longer lists the owner
    // is taken before the write commits.
    const listed = gate()
    runtime.finder.mockImplementationOnce(async () => {
      listed.finish()
      return []
    })
    const refreshing = runtime.service.refreshDiscovery()
    await listed.promise
    commit.release()
    await refreshing
    await sending

    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    await expectReopenAfterRediscovery(native, runtime)
  }, 15_000)

  it.each([
    { kind: 'message' as const },
    { kind: 'command' as const },
  ])('refuses a $kind whose queue discovery holds while the terminal prepares to type it', async ({ kind }) => {
    const native = await fixture()
    await native.seed([], (store) => store.setOpen(native.id, false, true))
    await native.control('idle')
    const runtime = native.connect()
    await runtime.service.start()
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)

    // Older work reaches the queue, and discovery holds it behind Reopen, after
    // the send passed its checks but while the controller reads the pane.
    const controller = runtime.terminal as unknown as {
      owner(...args: unknown[]): Promise<unknown>
    }
    const owner = controller.owner.bind(runtime.terminal)
    const send = runtime.terminal.send.bind(runtime.terminal)
    let refreshing: Promise<void> | undefined
    vi.spyOn(runtime.terminal, 'send').mockImplementationOnce(async (...args) => {
      vi.spyOn(controller, 'owner').mockImplementationOnce(async (...ownerArgs) => {
        const found = await owner(...ownerArgs)
        await runtime.store.update(native.id, (session) => {
          session.queuedPrompts = [{
            id: randomUUID(), content: 'Held until Reopen', createdAt: new Date().toISOString(),
          }]
          session.queuedCount = 1
        })
        refreshing = runtime.service.refreshDiscovery()
        await vi.waitFor(() => expect(runtime.store.get(native.id)?.interruption).toBeDefined())
        return found
      })
      return send(...args)
    })
    const sending = kind === 'command'
      ? runtime.service.executeCommand(native.id, '/usage')
      : runtime.service.sendMessage(native.id, 'Typed past the hold')
    await expect(sending)
      .rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/Reopen/) })
    await refreshing

    expect((await native.receipt()).pastes).toEqual([])
    expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
    expect(runtime.service.getSession(native.id)?.queuedPrompts?.map((prompt) => prompt.content))
      .toEqual(['Held until Reopen'])
  }, 15_000)

  it('wakes a held queue when discovery grants an admission it deferred', async () => {
    const native = await fixture()
    await native.seed(['Held until the owner returned'], (store) => store.setOpen(native.id, false, true))
    await native.control('waiting')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()

    // The send decides to queue; one pass then holds the returned owner's queue
    // behind Reopen, and the admitted write lands while the next pass's
    // snapshot, which lists the owner, is in flight.
    const list = runtime.finder.getMockImplementation()!
    const listing = gate()
    const listed = gate()
    let refreshing: Promise<void> | undefined
    const service = runtime.service as unknown as {
      shouldEnqueueTerminalPrompt(id: string): Promise<boolean>
    }
    const shouldEnqueue = service.shouldEnqueueTerminalPrompt.bind(runtime.service)
    vi.spyOn(service, 'shouldEnqueueTerminalPrompt').mockImplementationOnce(async (id) => {
      const decided = await shouldEnqueue(id)
      await runtime.service.refreshDiscovery()
      expect(runtime.service.getSession(native.id)?.interruption).toBeDefined()
      runtime.finder.mockImplementationOnce(async () => {
        listing.finish()
        await listed.promise
        return list()
      })
      refreshing = runtime.service.refreshDiscovery()
      await listing.promise
      return decided
    })
    await runtime.service.sendMessage(native.id, 'Admitted to the live owner', true)
    listed.finish()
    await refreshing
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()
    // Waiting for the owner's prompt again, which shows nothing.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual(['Held until the owner returned'])
    expect(runtime.service.getSession(native.id)?.queuedPrompts?.map((prompt) => prompt.content))
      .toEqual(['Admitted to the live owner'])
  }, 15_000)

  it('grants recovery to queued work whose publication failed after it committed', async () => {
    const native = await fixture()
    await native.seed([], (store) => store.setOpen(native.id, false, true))
    await native.control('waiting')
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.start()

    const content = 'Committed before publication failed'
    const service = runtime.service as unknown as {
      publish(session: { queuedPrompts?: Array<{ content: string }> }): void
    }
    const publish = service.publish.bind(runtime.service)
    let failed = false
    vi.spyOn(service, 'publish').mockImplementation((session) => {
      if (!failed && session.queuedPrompts?.some((prompt) => prompt.content === content)) {
        failed = true
        throw new Error('Publication failed after the queue write')
      }
      publish(session)
    })
    await expect(runtime.service.sendMessage(native.id, content, true)).rejects.toThrow()
    expect(failed).toBe(true)
    expect(runtime.service.getSession(native.id)?.queuedPrompts?.map((prompt) => prompt.content))
      .toEqual([content])

    await runtime.service.refreshDiscovery()
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])

    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.service.getSession(native.id)?.interruption).toBeUndefined()
    // Waiting for the owner's prompt again, which shows nothing.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

    await native.control('idle')
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect((await native.receipt()).submits).toEqual([content])
  }, 15_000)

  it('does not bypass the ordered startup queue phase when recovery rediscovers an owner', async () => {
    const native = await fixture()
    const content = 'Wait for ordered startup recovery'
    await native.seed([content])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()
    // This test advances recovery explicitly, not on the discovery interval.
    clearInterval(runtime.service['discoveryTimer'])

    runtime.finder.mockResolvedValueOnce([])
    await runtime.service.refreshDiscovery()
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)
    expect(runtime.service.getSession(native.id)?.queueState?.message).toMatch(/Reopen/)

    runtime.service['startupRecoveryPending'] = true
    const wake = vi.spyOn(runtime.service as unknown as {
      wakeTerminalQueue(id: string): void
    }, 'wakeTerminalQueue')
    await native.control('idle')
    await runtime.service['discoverSessions']()

    expect(wake).not.toHaveBeenCalled()
    expect(await native.receiptAfterInput()).toMatchObject({ pastes: [], submits: [] })
    expect(runtime.service.getSession(native.id)?.queuedPrompts).toHaveLength(1)

    // tmux can accept Enter and the queue can settle before the CLI records it.
    const releaseSubmit = await native.holdSubmit()
    await runtime.service['finishStartupRecovery']()
    await expectSettledDelivery(native, [content], [])
    expect(await native.receiptAfterInput()).toMatchObject({ pastes: [content], submits: [] })
    await releaseSubmit()
    await expectSettledDelivery(native, [content])
  }, 100_000)

  it.each(['interrupted', 'archived'] as const)(
    'requires Reopen after a waiting startup queue becomes %s',
    async (retained) => {
      const native = await fixture()
      await native.seed(['Wait in the retained session'])
      await native.control('waiting')
      const runtime = native.connect()
      await runtime.service.start()
      // Waiting for the owner's prompt, which shows nothing.
      expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
      expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)

      await runtime.store.update(native.id, (session) => {
        if (retained === 'archived') {
          session.archivedAt = new Date().toISOString()
        } else {
          session.interruption = {
            detectedAt: new Date().toISOString(),
            previousStatus: session.status,
          }
        }
      })
      runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
      await runtime.service['drainTerminalQueue'](native.id)

      expect(runtime.service.getSession(native.id)?.queueState).toMatchObject({
        state: 'waiting',
        message: expect.stringMatching(/Reopen/),
      })
      expect(runtime.service.getSession(native.id)?.queueState?.retryAt).toBeUndefined()
      expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    },
    15_000,
  )

  it('retires startup waiting safely when its FIFO is cleared with the owner', async () => {
    const native = await fixture()
    await native.seed(['Removed while readiness was pending'])
    await native.control('waiting')
    const runtime = native.connect()
    await runtime.service.start()
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)

    await runtime.store.update(native.id, (session) => {
      session.queuedPrompts = []
      session.queuedCount = 0
    })
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0

    await expect(runtime.service['drainNextTerminalPrompt'](native.id, false)).resolves.toBe(false)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
  }, 15_000)

  it('keeps startup lifecycle guards after a retryable composer refusal', async () => {
    const native = await fixture()
    await native.seed(['Retry only while this owner stays managed'])
    const runtime = native.connect()
    vi.spyOn(runtime.terminal, 'sendWhenIdle').mockRejectedValueOnce(Object.assign(
      new Error('The terminal started working before queued delivery; nothing was sent'),
      {
        statusCode: 409,
        uncertainDelivery: false,
        reasonCode: 'terminal-not-ready.queue',
      },
    ))

    await runtime.service.start()

    // The refusal was Copilot starting work, which ends by itself.
    expect(runtime.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)

    await runtime.store.setOpen(native.id, false, true)
    runtime.service['pendingTerminalQueueClaims'].get(native.id)!.retryAt = 0
    await runtime.service['drainTerminalQueue'](native.id)

    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState).toMatchObject({
      state: 'waiting',
      message: expect.stringMatching(/Reopen/),
    })
    expect(runtime.service.getSession(native.id)?.queueState?.retryAt).toBeUndefined()
    expect((await native.receipt()).pastes).toEqual([])
  }, 15_000)

  it('requires Reopen when managed ownership is lost while a retryable refusal settles', async () => {
    const native = await fixture()
    await native.seed(['Retain this refusal without an owner'])
    const runtime = native.connect()
    vi.spyOn(runtime.terminal, 'sendWhenIdle').mockRejectedValueOnce(Object.assign(
      new Error('The terminal started working before queued delivery; nothing was sent'),
      {
        statusCode: 409,
        uncertainDelivery: false,
        reasonCode: 'terminal-not-ready.queue',
      },
    ))
    const settle = runtime.store.settleTerminalQueuedPrompt.bind(runtime.store)
    vi.spyOn(runtime.store, 'settleTerminalQueuedPrompt').mockImplementationOnce(async (...args) => {
      const settled = await settle(...args)
      await runtime.store.setOpen(native.id, false, true)
      return settled
    })

    await runtime.service.start()

    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
    expect(runtime.service.getSession(native.id)?.queueState).toMatchObject({
      state: 'waiting',
      message: expect.stringMatching(/Reopen/),
    })
    expect(runtime.service.getSession(native.id)?.queueState?.retryAt).toBeUndefined()
    expect((await native.receipt()).pastes).toEqual([])
  }, 15_000)

  it('rebuilds a composer-readiness wait after restart and drains the durable FIFO once', async () => {
    const native = await fixture()
    const contents = ['/usage first after restart', '/usage second after restart', 'Final message after restart']
    await native.seed(contents)
    const first = native.connect()
    await native.control('waiting')
    await first.service.start()
    expect(first.service.getSession(native.id)).toMatchObject({
      queuedPrompts: contents.map((content) => ({ content })),
    })
    expect(first.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(first.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect((await native.receipt()).submits).toEqual([])
    await first.service.stop()

    const restarted = native.connect()
    await restarted.service.start()
    expect(restarted.service.getSession(native.id)).toMatchObject({
      queuedPrompts: contents.map((content) => ({ content })),
    })
    expect(restarted.service.getSession(native.id)?.queueState).toBeUndefined()
    expect(restarted.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect((await native.receipt()).submits).toEqual([])

    await native.control('idle')
    await expectSettledDelivery(native, contents)
    await Promise.all([
      restarted.service.refreshTranscripts(),
      restarted.service.refreshTranscripts(),
      restarted.service.refreshTranscripts(),
    ])
    expect(await native.receiptAfterInput()).toMatchObject({ pastes: contents, submits: contents })
  }, 70_000)

  it.each(['missing', 'unrecognized', 'throws'])('retries a transient %s capture without claiming or sending early', async (failure) => {
    const native = await fixture()
    await native.seed(['Retry after observation'])
    const runtime = native.connect()
    const capture = vi.spyOn(runtime.terminal, 'capture')
    if (failure === 'missing') capture.mockResolvedValueOnce(undefined)
    else if (failure === 'unrecognized') capture.mockResolvedValueOnce('Native pane is still loading')
    else capture.mockRejectedValueOnce(new Error('Transient native capture failure'))
    await runtime.service.start()
    expect((await native.receipt()).submits).toEqual([])
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    const delivered = await eventually(native.receipt, (receipt) => receipt.submits.length === 1, retryReadinessTimeout)
    expect(delivered.submits).toEqual(['Retry after observation'])
  }, 15_000)

  it('keeps pending startup work after an inconclusive boot owner probe', async () => {
    const native = await fixture()
    await native.seed(['Native owner survived'])
    const runtime = native.connect()
    vi.spyOn(runtime.terminal, 'has').mockRejectedValueOnce(new Error('Transient owner probe failure'))
    await runtime.service.start()
    expect((await native.receipt()).pastes).toEqual([])
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)
    await expectSettledDelivery(native, ['Native owner survived'])
    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 55_000)

  it('accepts a positively identified owner omitted from the initial aggregate listing', async () => {
    const native = await fixture()
    await native.seed(['Use the confirmed native owner'])
    const before = await native.receipt()
    const runtime = native.connect()
    runtime.finder.mockResolvedValueOnce([])
    const has = vi.spyOn(runtime.terminal, 'has')
    await runtime.service.start()
    expect(await runtime.finder.mock.results[0].value).toEqual([])
    expect(await has.mock.results[0].value).toBe(true)
    await expectSettledDelivery(native, ['Use the confirmed native owner'])
    expect((await native.receipt()).pid).toBe(before.pid)
    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 55_000)

  it('waits for rejected initial discovery and recovers on the existing schedule', async () => {
    const native = await fixture()
    await native.seed(['Await complete discovery'])
    const runtime = native.connect()
    runtime.finder.mockRejectedValueOnce(new Error('Transient initial discovery failure'))
    await runtime.service.start()
    expect((await native.receipt()).submits).toEqual([])
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(true)
    expect((await eventually(native.receipt, (receipt) => receipt.submits.length === 1, discoveryReadinessTimeout)).submits)
      .toEqual(['Await complete discovery'])
    expect(runtime.finder.mock.calls.length).toBeGreaterThan(1)
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 20_000)

  it('retains the exact FIFO head on a real claim-write refusal and retries once', async () => {
    const native = await fixture()
    await native.seed(['Retry durable claim'])
    const before = await native.persisted()
    let refused = false
    vi.mocked(writeFile).mockImplementation(async (...args) => {
      const target = path.join(native.stateDirectory, 'state.json.tmp')
      if (!refused && String(args[0]) === target &&
          JSON.parse(String(args[1])).sessions[native.id]?.terminalQueueDispatch) {
        refused = true
        await disk.mkdir(target)
        try { return await disk.writeFile(...args) }
        finally { await disk.rm(target, { recursive: true }) }
      }
      return disk.writeFile(...args)
    })
    const runtime = native.connect()
    await runtime.service.start()
    expect(refused).toBe(true)
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts).toEqual(before.queuedPrompts)
    expect((await eventually(native.receipt, (receipt) => receipt.submits.length === 1, retryReadinessTimeout)).submits)
      .toEqual(['Retry durable claim'])
    expect((await native.persisted()).queuedPrompts).toEqual([])
  }, 15_000)

  it('rejects initial discovery persistence failure without consuming work and permits explicit startup retry', async () => {
    const native = await fixture()
    await native.seed(['Await durable discovery'])
    const before = await native.persisted()
    let refused = false
    vi.mocked(writeFile).mockImplementation(async (...args) => {
      const target = path.join(native.stateDirectory, 'state.json.tmp')
      if (!refused && String(args[0]) === target) {
        refused = true
        await disk.mkdir(target)
        try { return await disk.writeFile(...args) }
        finally { await disk.rm(target, { recursive: true }) }
      }
      return disk.writeFile(...args)
    })
    const runtime = native.connect()
    await expect(runtime.service.start()).rejects.toMatchObject({ code: 'EISDIR' })
    expect(refused).toBe(true)
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts).toEqual(before.queuedPrompts)
    expect(runtime.service['nativeStartupDiscoveryReady']).toBe(false)
    expect(runtime.creates).not.toHaveBeenCalled()
    await runtime.service.start()
    expect((await eventually(native.receipt, (receipt) => receipt.submits.length === 1, discoveryReadinessTimeout)).submits)
      .toEqual(['Await durable discovery'])
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 20_000)

  it('backs off a persistent missing observation rather than hot-looping', async () => {
    const native = await fixture()
    await native.seed(['Wait for readable owner'])
    const runtime = native.connect()
    const capture = vi.spyOn(runtime.terminal, 'capture').mockResolvedValue(undefined)
    await runtime.service.start()
    const first = runtime.service['pendingTerminalQueueClaims'].get(native.id)!
    expect(first.retryDelay).toBe(1500)
    for (let index = 0; index < 8; index += 1) await runtime.service.refreshTranscripts()
    expect(capture).toHaveBeenCalledTimes(1)
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
  }, 15_000)

  it('revalidates managed-open state after the native observation and before claiming', async () => {
    const native = await fixture()
    await native.seed(['Must not reopen this session'])
    const runtime = native.connect()
    const entered = gate()
    const release = gate()
    const capture = runtime.terminal.capture.bind(runtime.terminal)
    vi.spyOn(runtime.terminal, 'capture').mockImplementationOnce(async (...args) => {
      entered.finish()
      await release.promise
      return capture(...args)
    })
    const starting = runtime.service.start()
    await entered.promise
    await runtime.store.setOpen(native.id, false, true)
    release.finish()
    await starting
    expect((await native.receipt()).pastes).toEqual([])
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.creates).not.toHaveBeenCalled()
  }, 15_000)

  it.each(['stop', 'delete', 'clear'] as const)('respects %s during the startup observation boundary', async (action) => {
    const native = await fixture()
    await native.seed(['Do not outlive the owner'])
    const runtime = native.connect()
    const entered = gate()
    const release = gate()
    const capture = runtime.terminal.capture.bind(runtime.terminal)
    vi.spyOn(runtime.terminal, 'capture').mockImplementationOnce(async (...args) => {
      entered.finish()
      await release.promise
      return capture(...args)
    })
    const starting = runtime.service.start()
    await entered.promise
    const changing = action === 'stop' ? runtime.service.stop()
      : action === 'delete' ? runtime.service.deleteSession(native.id)
        : runtime.service.clearConversation(native.id).then((value) => ({ value }), (error: unknown) => ({ error }))
    release.finish()
    const [, changed] = await Promise.all([starting, changing])
    if (action === 'clear') {
      expect(changed).toMatchObject({ error: { statusCode: 409 } })
      expect((await eventually(native.receipt, (receipt) => receipt.submits.length === 1, retryReadinessTimeout)).pastes)
        .toEqual(['Do not outlive the owner'])
      expect(runtime.store.isRetiredSession(native.id)).toBe(false)
    } else {
      expect((await native.receipt()).pastes).toEqual([])
      if (action === 'delete') expect(runtime.store.get(native.id)).toBeUndefined()
      else expect((await native.persisted()).queuedPrompts).toHaveLength(1)
    }
    if (action === 'stop') {
      await expect(runtime.service.start()).rejects.toMatchObject({ statusCode: 503 })
      const bytes = await readFile(path.join(native.stateDirectory, 'state.json'), 'utf8')
      await new Promise((resolve) => setTimeout(resolve, 80))
      expect(await readFile(path.join(native.stateDirectory, 'state.json'), 'utf8')).toBe(bytes)
    }
  }, 15_000)
})

describe('PR162 startup pump composition', () => {
  it.each(['message', 'command'] as const)(
    'resumes an answering %s committed during stop once across coalesced wakes and Clear',
    async (kind) => {
      const native = await fixture()
      const old = native.connect()
      await old.service.start()
      const content = kind === 'command' ? '/usage recovered before stop' : 'Recovered message before stop'
      const token = '2026-09-06T01:00:00.000Z'
      await old.store.update(native.id, (session) => {
        session.failedPrompt = { content, failedAt: token, uncertain: true }
      })
      const writing = gate()
      const releaseWrite = gate()
      let held = false
      vi.mocked(writeFile).mockImplementation(async (...args) => {
        if (!held && String(args[0]) === path.join(native.stateDirectory, 'state.json.tmp') &&
            JSON.parse(String(args[1])).sessions[native.id]?.queuedPrompts?.some(
              (prompt: { content: string }) => prompt.content === content,
            )) {
          held = true
          writing.finish()
          await releaseWrite.promise
        }
        return disk.writeFile(...args)
      })
      const sending = kind === 'command'
        ? old.service.executeCommand(native.id, content, true, token)
        : old.service.sendMessage(native.id, content, true, token)
      await writing.promise
      const stopping = old.service.stop()
      releaseWrite.finish()
      await Promise.all([sending, stopping])
      const before = await native.persisted()
      expect(before.queuedPrompts.map((prompt: { content: string }) => prompt.content)).toEqual([content])
      expect(before.failedPrompt).toBeUndefined()
      expect(before.recoveryResend).toBeUndefined()
      expect((await native.receipt()).pastes).toEqual([])
      await rm(native.eventsFile)
      forgetSessionEvents(native.id)

      const restarted = native.connect()
      const observing = gate()
      const releaseObservation = gate()
      const capture = restarted.terminal.capture.bind(restarted.terminal)
      vi.spyOn(restarted.terminal, 'capture').mockImplementationOnce(async (...args) => {
        observing.finish()
        await releaseObservation.promise
        return capture(...args)
      })
      const claims = vi.spyOn(restarted.store, 'claimTerminalQueuedPrompt')
      const starting = restarted.service.start()
      await observing.promise
      expect(restarted.service.start()).toBe(starting)
      restarted.service['wakeTerminalQueue'](native.id)
      restarted.service['wakeTerminalQueue'](native.id)
      restarted.service['wakeTerminalQueue'](native.id)
      const clearing = restarted.service.clearConversation(native.id)
        .then((value) => ({ value }), (error: unknown) => ({ error }))
      releaseObservation.finish()
      await starting
      expect(await clearing).toMatchObject({ error: { statusCode: 409 } })
      await vi.waitFor(() => expect(restarted.service['terminalQueueWakeups'].size).toBe(0))
      expect((await native.receipt()).submits).toEqual([content])
      expect((await native.receipt()).pastes).toEqual([content])
      expect((await native.receipt()).pid).toBe(native.pid)
      expect(claims).toHaveBeenCalledOnce()
      expect(claims.mock.calls[0][3]).toBe(true)
      expect((await native.persisted()).queuedPrompts).toEqual([])
      expect(restarted.service['startupTerminalQueues'].has(native.id)).toBe(false)
      await expect(kind === 'command'
        ? restarted.service.executeCommand(native.id, content, true, token)
        : restarted.service.sendMessage(native.id, content, true, token))
        .rejects.toMatchObject({ statusCode: 409 })
      expect(restarted.creates).not.toHaveBeenCalled()
      expect(restarted.sdk.resumeSession).not.toHaveBeenCalled()
    }, 15_000,
  )

  it.each([
    { readiness: 'ready', coalescedBatch: 'none' },
    { readiness: 'unreadable', coalescedBatch: 'none' },
    { readiness: 'no owner', coalescedBatch: 'none' },
    { readiness: 'unreadable', coalescedBatch: 'success' },
    { readiness: 'unreadable', coalescedBatch: 'refusal' },
  ] as const)(
    'retains startup eligibility until an accepted recovery acknowledgement settles ($readiness/$coalescedBatch)',
    async ({ readiness, coalescedBatch }) => {
      const { native, runtime, accepted, queued, token, claims, releaseAcknowledgement, setReadable } =
        await acceptedStartupRecovery(readiness)
      expect(runtime.service.getSession(native.id)?.failedPrompt).toBeUndefined()
      expect(runtime.store.recoveryResend(native.id)?.accepted).toBe(true)
      expect((await native.receipt()).pastes).toEqual([])
      expect.soft(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)
      if (coalescedBatch !== 'none') {
        await drainWithCoalescedMetadata(native, runtime, coalescedBatch === 'refusal')
        expect.soft(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)
        const persisted = await native.persisted()
        expect(persisted.recoveryResend).toMatchObject({ failedAt: token, accepted: true })
        expect(persisted.failedPrompt.failedAt).toBe(token)
        expect((await native.receipt()).pastes).toEqual([])
      }
      releaseAcknowledgement.finish()
      await vi.waitFor(() => expect(runtime.store.get(native.id)?.failedPrompt).toBeUndefined())
      if (readiness !== 'ready') {
        await vi.waitFor(() => expect(
          runtime.service['pendingTerminalQueueClaims'].has(native.id) || claims.mock.calls.length > 0,
        ).toBe(true))
        expect(claims).not.toHaveBeenCalled()
        expect((await native.receipt()).pastes).toEqual([])
        expect((await native.persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content))
          .toEqual([queued])
        setReadable()
      }
      if (readiness !== 'no owner') {
        // A refused coalesced read adds a bounded retry before native readiness.
        const completionTimeout = coalescedBatch === 'refusal' ? discoveryReadinessTimeout : retryReadinessTimeout
        expect((await eventually(native.receipt, (receipt) => receipt.submits.length === 1, completionTimeout)).submits)
          .toEqual([queued])
        expect(claims).toHaveBeenCalledOnce()
        expect(claims.mock.calls[0][3]).toBe(true)
        await vi.waitFor(() =>
          expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false),
        )
      }
      await expect(runtime.service.sendMessage(native.id, accepted, false, token))
        .rejects.toMatchObject({ statusCode: 409 })
      expect((await native.receipt()).pastes).not.toContain(accepted)
      expect(runtime.creates).not.toHaveBeenCalled()
    }, 20_000,
  )

  it.each(['newer recovery', 'unknown attempt'] as const)(
    'does not preserve the accepted exception for a %s after a coalesced refusal',
    async (replacement) => {
      const context = await acceptedStartupRecovery()
      const { native, runtime, accepted, queued, token, claims } = context
      const next = {
        content: replacement === 'unknown attempt' ? accepted : 'Newer recovery text',
        failedAt: `resend:${randomUUID()}`, uncertain: true,
      }
      await runtime.store.update(native.id, (session) => {
        session.failedPrompt = next
        if (replacement === 'unknown attempt') Object.assign(session, {
          recoveryResend: { failedAt: next.failedAt, content: next.content, accepted: false },
        })
      })
      expect(runtime.service['recoveryClaims'].get(token)?.accepted).toBe(true)
      await drainWithCoalescedMetadata(native, runtime, true)
      expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
      expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
      const acknowledgement = [...runtime.service['pendingAcknowledgements'].values()]
      context.releaseAcknowledgement.finish()
      await Promise.all(acknowledgement)
      context.setReadable()
      await runtime.service.refreshTranscripts()
      expect(runtime.service.getSession(native.id)?.failedPrompt).toEqual(next)
      expect((await native.persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content))
        .toEqual([queued])
      expect(claims).not.toHaveBeenCalled()
      expect((await native.receipt()).pastes).toEqual([])
    }, 15_000,
  )

  it('backs off coalesced accepted-recovery reads without relaxing the startup guard', async () => {
    const context = await acceptedStartupRecovery()
    const { native, runtime, claims, captures } = context
    await drainWithCoalescedMetadata(native, runtime, true)
    expect(runtime.service['pendingTerminalQueueClaims'].get(native.id)?.retryDelay).toBe(1500)
    for (let attempt = 0; attempt < 8; attempt += 1) {
      runtime.service['retryTerminalQueueClaim'](native.id, true)
    }
    const retry = runtime.service['pendingTerminalQueueClaims'].get(native.id)
    expect(retry?.retryDelay).toBe(60_000)
    const captureCount = captures.mock.calls.length
    for (let attempt = 0; attempt < 4; attempt += 1) await runtime.service.refreshTranscripts()
    expect(runtime.service['pendingTerminalQueueClaims'].get(native.id)).toEqual(retry)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(true)
    expect(captures).toHaveBeenCalledTimes(captureCount)
    expect(claims).not.toHaveBeenCalled()
    expect((await native.receipt()).pastes).toEqual([])
    const stopping = runtime.service.stop()
    context.releaseAcknowledgement.finish()
    await stopping
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
    expect((await native.receipt()).pastes).toEqual([])
  }, 15_000)

  it.each([
    { lifecycle: 'stop', cleanup: 'retry' },
    { lifecycle: 'delete', cleanup: 'retry' },
    { lifecycle: 'closed', cleanup: 'retry' },
    { lifecycle: 'unmanaged', cleanup: 'retry' },
    { lifecycle: 'backend changed', cleanup: 'retry' },
    { lifecycle: 'closed', cleanup: 'normal drain' },
    { lifecycle: 'unmanaged', cleanup: 'normal drain' },
    { lifecycle: 'backend changed', cleanup: 'normal drain' },
  ] as const)(
    'retires startup intent and cancels its accepted-ack wake after $lifecycle ($cleanup)',
    async ({ lifecycle, cleanup }) => {
      const context = await acceptedStartupRecovery()
      const { native, runtime, queued, claims } = context
      let changing: Promise<unknown> | undefined
      if (lifecycle === 'stop') changing = runtime.service.stop()
      else if (lifecycle === 'delete') {
        changing = runtime.service.deleteSession(native.id)
        await vi.waitFor(() => expect(runtime.service['deletingSessions'].has(native.id)).toBe(true))
      } else if (lifecycle === 'closed') await runtime.store.setOpen(native.id, false, true)
      else if (lifecycle === 'unmanaged') {
        await runtime.store.update(native.id, (session) => { Object.assign(session, { managedOpen: false }) })
      } else await runtime.store.setBackend(native.id, 'sdk')
      if (cleanup === 'normal drain') await runtime.service['drainTerminalQueue'](native.id)
      else runtime.service['retryTerminalQueueClaim'](native.id, true)
      expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
      expect(runtime.service['pendingTerminalQueueClaims'].has(native.id)).toBe(false)
      const acknowledgement = [...runtime.service['pendingAcknowledgements'].values()]
      context.setReadable()
      context.releaseAcknowledgement.finish()
      await Promise.all(acknowledgement)
      await changing
      await Promise.all([...runtime.service['terminalQueueWakeups'].values()])
      expect(claims).not.toHaveBeenCalled()
      expect((await native.receipt()).pastes).toEqual([])
      if (lifecycle === 'delete') expect(runtime.store.get(native.id)).toBeUndefined()
      else expect((await native.persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content))
        .toEqual([queued])
    }, 15_000,
  )

  it.each(['closed', 'unmanaged'] as const)(
    'does not turn an initially %s accepted receipt into ordinary startup delivery',
    async (lifecycle) => {
      const context = await acceptedStartupRecovery('ready', (store, id) =>
        lifecycle === 'closed' ? store.setOpen(id, false, true)
          : store.update(id, (session) => { Object.assign(session, { managedOpen: false }) }))
      const { native, runtime, queued, claims } = context
      expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
      const acknowledgement = [...runtime.service['pendingAcknowledgements'].values()]
      context.releaseAcknowledgement.finish()
      await Promise.all(acknowledgement)
      await Promise.all([...runtime.service['terminalQueueWakeups'].values()])
      expect(claims).not.toHaveBeenCalled()
      expect((await native.receipt()).pastes).toEqual([])
      expect((await native.persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content))
        .toEqual([queued])
    }, 15_000,
  )

  it('does not resurrect a cancelled acknowledgement wake when discovery reopens its metadata', async () => {
    const context = await acceptedStartupRecovery('ready')
    const { native, runtime, queued, claims } = context
    await runtime.store.setOpen(native.id, false, true)
    runtime.service['retryTerminalQueueClaim'](native.id, true)
    expect(runtime.service['startupTerminalQueues'].has(native.id)).toBe(false)
    await runtime.service.refreshDiscovery()
    expect(runtime.store.get(native.id)?.isOpen).toBe(true)
    expect(runtime.store.isManagedOpen(native.id)).toBe(false)
    // Even regained intent cannot revive the wake that was already retired.
    await runtime.store.update(native.id, (session) => { Object.assign(session, { managedOpen: true }) })
    expect(runtime.store.isManagedOpen(native.id)).toBe(true)
    const acknowledgement = [...runtime.service['pendingAcknowledgements'].values()]
    context.releaseAcknowledgement.finish()
    await Promise.all(acknowledgement)
    await Promise.all([...runtime.service['terminalQueueWakeups'].values()])
    expect(claims).not.toHaveBeenCalled()
    expect((await native.receipt()).pastes).toEqual([])
    expect((await native.persisted()).queuedPrompts.map((prompt: { content: string }) => prompt.content))
      .toEqual([queued])
  }, 15_000)
})
