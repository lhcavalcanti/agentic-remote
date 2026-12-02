import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, open, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, it } from 'vitest'

const MiB = 1024 * 1024

it('starts the managed listener with multi-GiB transcript history and refreshes new events', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'agentic-scale-'))
  const ids = [randomUUID(), randomUUID()]
  try {
    for (const [id, size] of [[ids[0], 2560 * MiB], [ids[1], 1280 * MiB]] as const) {
      const directory = path.join(home, 'session-state', id)
      await mkdir(directory, { recursive: true })
      const file = await open(path.join(directory, 'events.jsonl'), 'w')
      try {
        await file.write('{"type":"assistant.turn_start","id":"start","data":{}}\n', 0)
        // A sparse oversized historical line catches whole-file reads without
        // writing several GiB of test data on each promotion.
        await file.write('\n{"type":"user.message","id":"recent","data":{}}\n', size)
      } finally {
        await file.close()
      }
    }

    const { stdout } = await promisify(execFile)(process.execPath, [
      '--max-old-space-size=128', '--import', 'tsx', '--input-type=module', '--eval', `
        import { appendFile } from 'node:fs/promises'
        import path from 'node:path'
        import Fastify from 'fastify'
        import { AgentService } from './server/agent-service.ts'
        import { readSessionEvents, sessionEventLogVersion } from './server/event-log.ts'
        import { SessionStore } from './server/session-store.ts'
        import { startManagedServer, silentStartupPhases } from './server/startup-phases.ts'
        const home = process.env.COPILOT_HOME
        const ids = ${JSON.stringify(ids)}
        const snapshot = {}
        const service = new AgentService(
          new SessionStore(path.join(home, 'store')),
          { start: async () => {}, stop: async () => [], listSessions: async () => [],
            rpc: { models: { list: async () => ({ models: [] }) } } },
          async () => ids.map(id => ({ id, cwd: home, title: 'Synthetic', updatedAt: new Date().toISOString() })),
          async () => {},
          async id => {
            const events = await readSessionEvents(id)
            snapshot[id] = events.map(event => event.id)
            return events
          },
          sessionEventLogVersion,
          { has: async () => true, send: async () => false, cancel: async () => false },
          async () => undefined, async () => undefined,
        )
        const app = Fastify()
        try {
          app.get('/ready', async () => ids.map(id => snapshot[id]))
          const began = performance.now()
          await startManagedServer(app, service, { host: '127.0.0.1', port: 0 }, silentStartupPhases)
          const readyMs = performance.now() - began
          const initial = (await app.inject({ url: '/ready' })).json()
          await appendFile(path.join(home, 'session-state', ids[1], 'events.jsonl'),
            '{"type":"session.idle","id":"new","data":{}}\\n')
          await service.refreshTranscripts()
          const updated = (await app.inject({ url: '/ready' })).json()
          console.log(JSON.stringify({ initial, updated, readyMs, maxRSS: process.resourceUsage().maxRSS }))
        } finally {
          await app.close()
          await service.stop()
        }
      `,
    ], { env: { ...process.env, COPILOT_HOME: home }, timeout: 45_000 })
    const { initial, updated, readyMs, maxRSS } = JSON.parse(stdout.trim().split('\n').at(-1)!)
    expect(initial).toEqual([['start', 'recent'], ['start', 'recent']])
    expect(updated).toEqual([['start', 'recent'], ['start', 'recent', 'new']])
    expect(readyMs).toBeLessThan(30_000)
    expect(maxRSS).toBeLessThan(384 * 1024)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}, 55_000)
