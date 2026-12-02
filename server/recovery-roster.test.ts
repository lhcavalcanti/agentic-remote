import { mkdtemp, mkdir, open, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildRecoveryRoster } from './recovery-roster.js'

const host = 'hub.example.test'
const headers = { host, origin: `https://${host}` }
let directory: string
let app: Awaited<ReturnType<typeof buildRecoveryRoster>> | undefined

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'agentic-roster-'))
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', headers.origin)
})

afterEach(async () => {
  await app?.close()
  app = undefined
  await rm(directory, { recursive: true, force: true })
  vi.unstubAllEnvs()
})

describe('read-only recovery roster', () => {
  it('serves only saved local metadata, without touching transcripts, queues, or checkpoints', async () => {
    const primary = path.join(directory, 'state.json')
    const saved = JSON.stringify({ version: 1, retiredSessionIds: ['retired'], sessions: {
      kept: { managedOpen: true, title: '<script>oops</script>', updatedAt: '2026-12-01',
        messages: [{ content: 'private transcript' }], queuedPrompts: [{ prompt: 'private draft' }] },
      closed: { isOpen: true, closedAt: '2026-11-30', title: 'Closed' },
      archived: { isOpen: true, archivedAt: '2026-11-30', title: 'Archived' },
      retired: { isOpen: true, title: 'Retired' },
      suspended: { isOpen: true, suspended: true, title: 'Suspended' },
      external: { isOpen: false, title: 'External' },
    } })
    await writeFile(primary, saved)
    const claude = path.join(directory, 'claude')
    await mkdir(claude)
    await writeFile(path.join(claude, 'state.json'), JSON.stringify({
      version: 1, sessions: { claude: { isOpen: true, title: 'Claude open' } },
    }))
    app = await buildRecoveryRoster(directory)
    const list = await app.inject({ url: '/api/recovery/sessions', headers })
    expect(list.statusCode).toBe(200)
    expect(list.headers['cache-control']).toBe('no-store')
    expect(list.json()).toEqual({ mode: 'recovery', unavailable: [], sessions: [
      { title: '<script>oops</script>', provider: 'copilot', updatedAt: '2026-12-01T00:00:00.000Z' },
      { title: 'Claude open', provider: 'claude' },
    ] })
    const page = await app.inject({ url: '/recovery', headers })
    expect(page.body).toContain('&lt;script&gt;oops&lt;/script&gt;')
    expect(page.body).not.toContain('<script>')
    expect((await app.inject({ url: '/api/health', headers })).statusCode).toBe(503)
    expect((await app.inject({ url: '/api/sessions', headers })).statusCode).toBe(503)
    expect((await app.inject({ url: '/health', headers })).json()).toEqual({ ok: false, mode: 'recovery' })
    for (const [method, url] of [
      ['POST', '/api/computers/x/sessions/y/messages'], ['POST', '/api/schedules'],
      ['DELETE', '/api/computers/x/sessions/y'], ['GET', '/api/events'],
    ] as const) {
      expect((await app.inject({ method, url, headers })).statusCode).toBe(404)
    }
    expect(await readFile(primary, 'utf8')).toBe(saved)
  })

  it('enforces the configured host and origin on the browser page and API', async () => {
    app = await buildRecoveryRoster(directory)
    for (const url of ['/', '/recovery', '/api/recovery/sessions']) {
      for (const bad of [{ host: 'outside.example.test' }, { ...headers, origin: 'https://outside.example.test' }]) {
        expect((await app.inject({ url, headers: bad })).statusCode).toBe(403)
      }
    }
  })

  it.each(['missing', 'invalid', 'oversized', 'symlink'])('reports a %s checkpoint without starting the regular hub', async (kind) => {
    const file = path.join(directory, 'state.json')
    if (kind === 'invalid') await writeFile(file, '{')
    if (kind === 'oversized') {
      const handle = await open(file, 'w')
      await handle.truncate(128 * 1024 * 1024)
      await handle.close()
    }
    if (kind === 'symlink') {
      await writeFile(path.join(directory, 'unexpected'), '{"version":1,"sessions":{}}')
      await symlink('unexpected', file)
    }
    app = await buildRecoveryRoster(directory)
    const list = await app.inject({ url: '/api/recovery/sessions', headers })
    expect(list.statusCode).toBe(503)
    expect(list.json()).toEqual({ mode: 'recovery', unavailable: ['copilot'], sessions: [] })
    expect((await app.inject({ url: '/recovery', headers })).body).toContain('Some checkpoints could not be read')
  })
})
