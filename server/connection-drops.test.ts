import { Writable } from 'node:stream'
import Fastify from 'fastify'
import { afterEach, describe, expect, it } from 'vitest'
import { registerConnectionDropRoute } from './connection-drops.js'

const apps: ReturnType<typeof Fastify>[] = []
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()))
})

async function route() {
  const lines: Record<string, unknown>[] = []
  const stream = new Writable({
    write(chunk, _encoding, done) {
      lines.push(JSON.parse(String(chunk)) as Record<string, unknown>)
      done()
    },
  })
  const app = Fastify({ logger: { level: 'info', stream } })
  apps.push(app)
  registerConnectionDropRoute(app)
  await app.ready()
  const post = (payload: unknown, host = '10.0.0.181:4317') => app.inject({
    method: 'POST',
    url: '/api/diagnostics/connection-drop',
    headers: { host, 'content-type': 'application/json' },
    payload: typeof payload === 'string' ? payload : JSON.stringify(payload),
  })
  const drops = () => lines.filter((line) => line.event === 'connection.drop')
  return { post, drops }
}

describe('connection drop route', () => {
  it('logs one line with the fixed fields, drops anything else, and never the host', async () => {
    const { post, drops } = await route()
    const sent = await post({ cause: 'hub-not-answering', seconds: 42, samePage: true, url: '/sessions/secret-id', note: 'private' }, 'hub.example.com')
    const atAddress = await post({ cause: 'other', seconds: 0, samePage: false })

    expect([sent.statusCode, atAddress.statusCode]).toEqual([204, 204])
    expect(drops()).toEqual([
      expect.objectContaining({ event: 'connection.drop', cause: 'hub-not-answering', seconds: 42, samePage: true, address: 'name' }),
      expect.objectContaining({ event: 'connection.drop', cause: 'other', seconds: 0, samePage: false, address: 'ip' }),
    ])
    const logged = JSON.stringify(drops())
    for (const text of ['secret-id', 'private', 'hub.example.com', '10.0.0.181']) expect(logged).not.toContain(text)
  })

  it('refuses an unknown cause, a time out of range or an oversized body, echoing nothing', async () => {
    const { post, drops } = await route()
    const refused = [
      await post({ cause: 'made-up', seconds: 1, samePage: true }),
      await post({ cause: 'offline', seconds: 31 * 86_400, samePage: true }),
      await post({ cause: 'offline', seconds: 1, samePage: true, pad: 'x'.repeat(2_000) }),
    ]

    expect(refused.map(({ statusCode }) => statusCode)).toEqual([400, 400, 413])
    expect(refused[0].json()).toEqual({ error: 'Invalid connection drop' })
    expect(refused[1].json()).toEqual({ error: 'Invalid connection drop' })
    expect(refused[2].body).not.toContain('xxxx')
    expect(drops()).toEqual([])
  })
})
