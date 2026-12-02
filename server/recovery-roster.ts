import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import path from 'node:path'
import Fastify from 'fastify'
import { originPolicy, requestOriginAllowed } from './api-origin.js'
import { resolveDataDirectory } from './paths.js'

const maxStateBytes = 64 * 1024 * 1024
type Provider = 'copilot' | 'claude'
type RosterEntry = { title: string; provider: Provider; updatedAt?: string }
type Snapshot = { sessions: RosterEntry[]; unavailable: Provider[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

async function readRoster(file: string, provider: Provider): Promise<RosterEntry[]> {
  let handle: Awaited<ReturnType<typeof open>>
  try {
    handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  } catch (error) {
    if (provider === 'claude' && (error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size > maxStateBytes) throw new Error('Unsupported roster file')
    const buffer = Buffer.allocUnsafe(stat.size + 1)
    let offset = 0
    // SessionStore atomically replaces its checkpoint; an open fd is a snapshot.
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset)
      if (!bytesRead) break
      offset += bytesRead
    }
    if (offset !== stat.size) throw new Error('Roster file changed during read')
    const state: unknown = JSON.parse(buffer.toString('utf8', 0, offset))
    if (!isRecord(state) || state.version !== 1 || !isRecord(state.sessions)) {
      throw new Error('Unsupported roster format')
    }
    const retired = new Set(Array.isArray(state.retiredSessionIds) ? state.retiredSessionIds : [])
    const sessions: RosterEntry[] = []
    for (const [id, session] of Object.entries(state.sessions)) {
      if (!isRecord(session) || retired.has(id) || session.archivedAt || session.closedAt ||
        session.suspended === true || (session.managedOpen !== true && session.isOpen !== true)) continue
      sessions.push({
        title: typeof session.title === 'string' ? session.title.slice(0, 256) : 'Untitled session',
        provider,
        ...(typeof session.updatedAt === 'string' && Number.isFinite(Date.parse(session.updatedAt))
          ? { updatedAt: new Date(session.updatedAt).toISOString() } : {}),
      })
    }
    return sessions.sort((left, right) => (right.updatedAt ?? '').localeCompare(left.updatedAt ?? ''))
  } finally {
    await handle.close()
  }
}

async function readSnapshot(directory: string): Promise<Snapshot> {
  const snapshot: Snapshot = { sessions: [], unavailable: [] }
  for (const provider of ['copilot', 'claude'] as const) {
    try {
      const state = provider === 'claude' ? path.join(directory, 'claude') : directory
      snapshot.sessions.push(...await readRoster(path.join(state, 'state.json'), provider))
    } catch {
      snapshot.unavailable.push(provider)
    }
  }
  return snapshot
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export async function buildRecoveryRoster(directory = resolveDataDirectory(), logger = false) {
  const policy = originPolicy()
  const snapshot = await readSnapshot(directory)
  const app = Fastify({ logger })
  app.addHook('onRequest', async (request, reply) => {
    reply.header('cache-control', 'no-store')
    reply.header('content-security-policy', "default-src 'none'; frame-ancestors 'none'")
    reply.header('x-content-type-options', 'nosniff')
    if (!requestOriginAllowed(request.headers.host, request.headers.origin, policy)) {
      return reply.code(403).send({ error: 'Origin is not allowed' })
    }
  })
  for (const route of ['/health', '/api/health', '/api/sessions']) {
    app.get(route, async (_request, reply) =>
      reply.header('x-agentic-remote-mode', 'recovery').code(503).send({ ok: false, mode: 'recovery' }),
    )
  }
  app.get('/api/recovery/sessions', async (_request, reply) =>
    reply.code(snapshot.unavailable.length ? 503 : 200).send({ mode: 'recovery', ...snapshot }),
  )
  const warning = snapshot.unavailable.length
    ? `<p>Some checkpoints could not be read: ${snapshot.unavailable.join(', ')}.</p>` : ''
  const list = snapshot.sessions
    .map(({ title, provider }) => `<li>${escapeHtml(title)} (${provider})</li>`).join('')
  const page = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agentic Remote recovery</title><h1>Agentic Remote recovery</h1>
<p>Read-only snapshot of local sessions from the last saved checkpoints. Live status, transcripts,
paired computers, sending and scheduled work are unavailable.</p>${warning}
${list ? `<ul>${list}</ul>` : '<p>No saved open sessions were found.</p>'}</html>`
  for (const route of ['/', '/recovery']) {
    app.get(route, async (_request, reply) => reply.type('text/html').send(page))
  }
  return app
}
