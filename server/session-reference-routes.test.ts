import type { AddressInfo } from 'node:net'
import { networkInterfaces } from 'node:os'
import Fastify, { type FastifyInstance } from 'fastify'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionReferenceError } from './session-reference-grants.js'
import { registerSessionReferenceRoutes } from './session-reference-routes.js'

describe('session reference routes', () => {
  const file = '/uploads/session-a/mention.md'
  let app: FastifyInstance
  let port: number
  const ask = vi.fn()
  const tell = vi.fn()

  beforeEach(async () => {
    ask.mockReset().mockResolvedValue('Port 4317.')
    tell.mockReset().mockResolvedValue('It has your message.')
    app = Fastify()
    registerSessionReferenceRoutes(app, { ask, tell })
    await app.listen({ host: '0.0.0.0', port: 0 })
    port = (app.server.address() as AddressInfo).port
  })

  afterEach(() => app.close())

  async function post(body: unknown, headers: Record<string, string> = {}, host = '127.0.0.1', use = 'ask') {
    const response = await fetch(`http://${host}:${port}/agent/references/${use}`, {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
    })
    return { status: response.status, body: await response.json() as { text?: string; error?: string } }
  }

  it('answers a question about the mentioned session', async () => {
    expect(await post({ file, text: '  Which port does it use? ' })).toEqual({ status: 200, body: { text: 'Port 4317.' } })
    expect(ask).toHaveBeenCalledExactlyOnceWith(file, 'Which port does it use?')
  })

  it('takes a message for the mentioned session', async () => {
    expect(await post({ file, text: ' Port 4317 is taken.\n' }, {}, undefined, 'tell'))
      .toEqual({ status: 200, body: { text: 'It has your message.' } })
    expect(tell).toHaveBeenCalledExactlyOnceWith(file, 'Port 4317 is taken.')
    expect(await post({ file, text: 'a'.repeat(6_001) }, {}, undefined, 'tell')).toEqual({
      status: 400, body: { error: 'Say what to tell it, in at most 6,000 characters.' },
    })
    expect((await post({ file, text: 'Hello' }, { origin: 'https://agentic.example' }, undefined, 'tell')).status).toBe(403)
    expect(tell).toHaveBeenCalledOnce()
  })

  it.each([
    ['a page', { origin: 'https://agentic.example' }],
    ['a page that names no origin', { 'sec-fetch-site': 'none' }],
    ['a proxy', { 'x-forwarded-for': '203.0.113.7' }],
    ['a tunnel', { 'cf-connecting-ip': '203.0.113.7' }],
    ['a standard proxy', { forwarded: 'for=203.0.113.7' }],
    ['a proxy that names only the scheme', { 'x-forwarded-proto': 'https' }],
    ['a proxy that names only itself', { via: '1.1 proxy' }],
    ['a proxy that names only the client', { 'x-real-ip': '203.0.113.7' }],
  ])('refuses %s', async (_case, headers) => {
    expect((await post({ file, text: 'Hello?' }, headers)).status).toBe(403)
    expect(ask).not.toHaveBeenCalled()
  })

  it('takes a request to any of this computer\'s own addresses, its name\'s as well, and none from another', async () => {
    const own = Object.values(networkInterfaces()).flat().find((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    if (own) expect((await post({ file, text: 'Hello?' }, {}, own.address)).status).toBe(200)
    // Debian's address for the computer's own name, which is reached from 127.0.0.1.
    if (process.platform === 'linux') expect((await post({ file, text: 'Hello?' }, {}, '127.0.1.1')).status).toBe(200)
    // Nothing here can come from elsewhere, so the injected socket stands in for it.
    const response = await app.inject({
      method: 'POST', url: '/agent/references/ask', remoteAddress: '203.0.113.7', payload: { file, text: 'Hello?' },
    })
    expect(response.statusCode).toBe(403)
  })

  it.each([
    [{ file: 'x' }, 'Say what to ask, in at most 4,000 characters.'],
    [{ file: 'x', text: '  ' }, 'Say what to ask, in at most 4,000 characters.'],
    [{ file: 'x', text: 'a'.repeat(4_001) }, 'Say what to ask, in at most 4,000 characters.'],
    [{ text: 'Hello?' }, 'Name the file of the mention.'],
  ])('refuses an incomplete request %#', async (body, error) => {
    expect(await post(body)).toEqual({ status: 400, body: { error } })
  })

  it('says why the session could not answer', async () => {
    ask.mockRejectedValueOnce(new SessionReferenceError('Course Platform was cleared.', 404))
    expect(await post({ file, text: 'Hello?' })).toEqual({ status: 404, body: { error: 'Course Platform was cleared.' } })
  })
})
