import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { networkInterfaces, tmpdir } from 'node:os'
import path from 'node:path'
import Fastify, { type FastifyInstance } from 'fastify'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionReferenceError, SessionReferenceGrants } from './session-reference-grants.js'
import { registerSessionReferenceRoutes } from './session-reference-routes.js'

describe('session reference routes', () => {
  const target = { computerId: 'computer-b', sessionId: 'session-b', title: 'Course Platform' }
  let root: string
  let file: string
  let app: FastifyInstance
  let port: number
  const ask = vi.fn()

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'reference-routes-'))
    const uploads = path.join(root, 'uploads')
    file = path.join(uploads, 'session-a', '0b54a8c1-3a35-4a0e-9d7e-0f5c6a5d1a11-session_computer-b_session-b.md')
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, '# Course Platform\n')
    const grants = new SessionReferenceGrants([path.join(root, 'none'), uploads])
    await grants.grant(file, target)
    ask.mockReset().mockResolvedValue({ answer: 'Port 4317.' })
    app = Fastify()
    registerSessionReferenceRoutes(app, grants, { ask })
    await app.listen({ host: '0.0.0.0', port: 0 })
    port = (app.server.address() as AddressInfo).port
  })

  afterEach(async () => {
    await app.close()
    await rm(root, { recursive: true, force: true })
  })

  async function post(body: unknown, headers: Record<string, string> = {}, host = '127.0.0.1') {
    const response = await fetch(`http://${host}:${port}/agent/references/ask`, {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
    })
    return { status: response.status, body: await response.json() as { text?: string; error?: string } }
  }

  it('answers a question about the mentioned session', async () => {
    expect(await post({ file, text: '  Which port does it use? ' })).toEqual({ status: 200, body: { text: 'Port 4317.' } })
    expect(ask).toHaveBeenCalledExactlyOnceWith(target, 'Which port does it use?')
  })

  it('says when the answer may be behind, incomplete, or among the last', async () => {
    ask.mockResolvedValue({ answer: 'Not yet.', contextTrimmed: true, busy: 'It is running: Editing files.' })
    let text = ''
    for (let use = 0; use < 8; use += 1) text = (await post({ file, text: 'Is it done?' })).body.text!
    expect(text).toBe([
      'Not yet.',
      '',
      'Note: Course Platform is too long to read whole, so this comes from its latest messages.',
      'Note: Course Platform is in the middle of its work, which this answer cannot see. It is running: Editing files.',
      'Note: 2 questions left for this mention.',
    ].join('\n'))
  })

  it.each([
    ['a page', { origin: 'https://agentic.example' }],
    ['a page that names no origin', { 'sec-fetch-site': 'none' }],
    ['a proxy', { 'x-forwarded-for': '203.0.113.7' }],
    ['a tunnel', { 'cf-connecting-ip': '203.0.113.7' }],
    ['a standard proxy', { forwarded: 'for=203.0.113.7' }],
  ])('refuses %s', async (_case, headers) => {
    expect((await post({ file, text: 'Hello?' }, headers)).status).toBe(403)
    expect(ask).not.toHaveBeenCalled()
  })

  it('takes a request to any of this computer\'s own addresses, and none from another', async () => {
    const own = Object.values(networkInterfaces()).flat().find((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    if (own) expect((await post({ file, text: 'Hello?' }, {}, own.address)).status).toBe(200)
    // Nothing here can come from elsewhere, so the injected socket stands in for it.
    const response = await app.inject({
      method: 'POST', url: '/agent/references/ask', remoteAddress: '203.0.113.7', payload: { file, text: 'Hello?' },
    })
    expect(response.statusCode).toBe(403)
  })

  it('answers one question at a time for a session, without using up the one it refuses', async () => {
    let answer!: (value: { answer: string }) => void
    ask.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
    const first = post({ file, text: 'First?' })
    await vi.waitFor(() => expect(ask).toHaveBeenCalledOnce())
    expect(await post({ file, text: 'Second?' })).toEqual({
      status: 409, body: { error: 'Your last question is still being answered. Wait for it, then ask again.' },
    })
    answer({ answer: 'One.' })
    expect((await first).body).toEqual({ text: 'One.' })
    for (let use = 0; use < 9; use += 1) expect((await post({ file, text: 'Again?' })).status).toBe(200)
    expect((await post({ file, text: 'Again?' })).status).toBe(429)
  })

  it.each([
    [{ file: 'x' }, 'Say what to ask, in at most 4,000 characters.'],
    [{ file: 'x', text: '  ' }, 'Say what to ask, in at most 4,000 characters.'],
    [{ file: 'x', text: 'a'.repeat(4_001) }, 'Say what to ask, in at most 4,000 characters.'],
    [{ text: 'Hello?' }, 'Name the file of the mention.'],
  ])('refuses an incomplete request %#', async (body, error) => {
    expect(await post(body)).toEqual({ status: 400, body: { error } })
  })

  it('passes on why the session could not answer, and hides what only a log should hold', async () => {
    ask.mockRejectedValueOnce(new SessionReferenceError('Course Platform was cleared.', 404))
    expect(await post({ file, text: 'Hello?' })).toEqual({ status: 404, body: { error: 'Course Platform was cleared.' } })
    ask.mockRejectedValueOnce(new Error('ENOENT /home/someone/.agentic-remote/state.json'))
    expect(await post({ file, text: 'Hello?' })).toEqual({
      status: 502, body: { error: 'Course Platform could not answer. Try again later, or read its summary.' },
    })
  })
})
