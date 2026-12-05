import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import WebSocket, { WebSocketServer } from 'ws'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from './app.js'
import { RemoteNodeClient } from './remote-node-client.js'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

async function pairedNode() {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify(request.url === '/node-api/info'
      ? { id: 'node-test', name: 'Test computer', version: '2.16.0' }
      : { sessions: [] }))
  })
  const stream = new WebSocketServer({ server, autoPong: false })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const token = 'synthetic-pairing-secret'
  const computer = {
    id: 'node-test', name: 'Test computer', token, lifecycleGeneration: 'paired',
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  }
  const warn = vi.fn()
  const client = new RemoteNodeClient(computer, { warn })
  return {
    client, stream, token, warn,
    async connect() {
      const peer = once(stream, 'connection') as Promise<[WebSocket]>
      const status = once(client, 'status')
      client.connect()
      const [socket] = await peer
      expect(await status).toEqual([true])
      return socket
    },
    async close() {
      client.stop()
      for (const socket of stream.clients) socket.terminate()
      await new Promise<void>((resolve) => stream.close(() => resolve()))
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

describe('hub-to-node event sockets', () => {
  it('does not let successful HTTP reads revive a closed event socket and redacts its close reason', async () => {
    const node = await pairedNode()
    try {
      const socket = await node.connect()
      const nextStatus = once(node.client, 'status')
      socket.close(4001, `closed ${node.token}`)
      expect(await nextStatus).toEqual([false])

      expect(await node.client.getInfo()).toMatchObject({ id: 'node-test' })
      expect(await node.client.listSessions()).toEqual([])
      expect(node.client.online).toBe(false)
      expect(node.warn).toHaveBeenCalledOnce()
      expect(node.warn).toHaveBeenCalledWith(
        expect.objectContaining({ computerId: 'node-test', code: 4001, reason: 'closed [redacted]' }),
        expect.stringContaining('event socket closed'),
      )
      expect(JSON.stringify(node.warn.mock.calls)).not.toContain(node.token)
    } finally {
      await node.close()
    }
  })

  it('marks a node offline after a missed pong and retires the heartbeat timer', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const node = await pairedNode()
    try {
      const socket = await node.connect()
      const ping = once(socket, 'ping')
      await vi.advanceTimersByTimeAsync(25_000)
      await ping
      const closed = once(node.client, 'status')
      await vi.advanceTimersByTimeAsync(25_000)
      expect(await closed).toEqual([false])
      expect(vi.getTimerCount()).toBe(0)
      expect(node.warn).toHaveBeenCalledOnce()
      expect(node.warn.mock.calls[0]?.[0]).toMatchObject({ reason: 'Missed pong' })
    } finally {
      await node.close()
    }
  })
})

it('keeps browser event sockets alive and closes one that stops answering pings', async () => {
  vi.stubEnv('AGENTIC_REMOTE_ALLOWED_ORIGINS', '')
  vi.stubEnv('AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER', '')
  const directory = await mkdtemp(join(tmpdir(), 'ar-hub-heartbeat-'))
  const runtime = await buildApp({ dataDirectory: directory, logger: false, managerAgent: false })
  const address = await runtime.app.listen({ host: '127.0.0.1', port: 0 })
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  const socket = new WebSocket(`${address.replace('http:', 'ws:')}/api/events?keepalive=1`, { autoPong: false })
  try {
    const heartbeat = once(socket, 'message')
    await once(socket, 'open')
    expect((await heartbeat)[0].toString()).toBe('{"type":"keepalive"}')
    const first = once(socket, 'ping')
    await vi.advanceTimersByTimeAsync(25_000)
    await first
    const pong = once([...runtime.app.websocketServer.clients][0]!, 'pong')
    socket.pong()
    await pong
    const second = once(socket, 'ping')
    await vi.advanceTimersByTimeAsync(25_000)
    await second
    const closed = once(socket, 'close')
    await vi.advanceTimersByTimeAsync(25_000)
    expect((await closed)[0]).toBe(1006)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    socket.terminate()
    await runtime.app.close()
    await rm(directory, { recursive: true, force: true })
  }
})
