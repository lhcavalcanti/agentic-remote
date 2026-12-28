import { once } from 'node:events'
import { createServer, type RequestListener, type Server } from 'node:http'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WebSocketServer } from 'ws'
import { RemoteNodeClient } from './remote-node-client.js'
import { NODE_EVENT_IDENTITY_HEADER, nodeEventIdentity } from '../shared/event-socket.js'
import { TERMINAL_REQUEST_TIMEOUT_MS, TERMINAL_STARTUP_TIMEOUT_MS } from '../shared/terminal-timing.js'

const servers: Server[] = []
const session = {
  id: 'local-session', title: 'Untouched hub session', cwd: '/fixture',
  updatedAt: '2026-09-05T00:00:00.000Z', status: 'idle', isOpen: true, messages: [],
}

async function listen(handler: RequestListener): Promise<string> {
  const server = createServer(handler)
  servers.push(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Fixture server has no TCP address')
  return `http://127.0.0.1:${address.port}`
}

function client(baseUrl: string): RemoteNodeClient {
  return new RemoteNodeClient({
    id: 'paired-node', name: 'Synthetic paired node', baseUrl, token: 'fixture-node-token',
  })
}

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  await Promise.all(servers.splice(0).map((server) => {
    const closed = new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
    server.closeAllConnections()
    return closed
  }))
})

it('forks on the paired node and rejects a child with a different parent', async () => {
  const fork = { ...session, id: 'fixture-child', forkedFrom: { sessionId: 'parent id' } }
  const fetch = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ session: fork }))
    .mockResolvedValueOnce(Response.json({ session }))
  const node = client('http://127.0.0.1:4317')
  try {
    await expect(node.forkSession('parent id', { workspace: 'same-folder' })).resolves.toEqual(fork)
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:4317/node-api/sessions/parent%20id/fork', expect.objectContaining({
      method: 'POST', body: '{"workspace":"same-folder"}',
    }))
    await expect(node.forkSession('parent id', { workspace: 'same-folder' }))
      .rejects.toMatchObject({ statusCode: 502, uncertainDelivery: true })
  } finally {
    node.stop()
  }
})

it('keeps a node’s bare fork refusal definite, and its stated doubt unclear', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ error: 'This folder is not in a Git repository.' }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ error: 'The parent changed.' }, { status: 412 }))
    .mockResolvedValueOnce(Response.json({ error: 'Pairing changed mid-fork.', uncertainDelivery: true }, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ error: 'Request timed out.' }, { status: 408 }))
    .mockResolvedValueOnce(Response.json({ error: 'Unexpected server error' }, { status: 500 }))
    .mockResolvedValueOnce(new Response('{"error":"Pairing chan', { status: 409 }))
  const node = client('http://127.0.0.1:4317')
  try {
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false, message: 'This folder is not in a Git repository.' })
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 412, uncertainDelivery: false })
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 408, uncertainDelivery: true })
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 500, uncertainDelivery: true })
    // A body cut short may have stated a doubt.
    await expect(node.forkSession('parent id', { workspace: 'worktree' }))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
  } finally {
    node.stop()
  }
})

it('refuses retained deletion on a legacy node without changing ordinary DELETE', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({}, { status: 404 }))
  const node = client('http://127.0.0.1:4317')
  try {
    await expect(node.deleteRetainedSession('retained session', '2026-12-20T08:00:00.000Z')).rejects.toMatchObject({
      statusCode: 409, message: expect.stringContaining('Nothing was deleted.'),
    })

    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      'http://127.0.0.1:4317/node-api/sessions/retained%20session/closed?closedAt=2026-12-20T08%3A00%3A00.000Z',
      expect.objectContaining({ method: 'DELETE' }),
    )
    fetch.mockResolvedValueOnce(Response.json({ ok: true }))
    await node.deleteSession('open session')
    expect(fetch).toHaveBeenLastCalledWith(
      'http://127.0.0.1:4317/node-api/sessions/open%20session',
      expect.objectContaining({ method: 'DELETE' }),
    )
  } finally {
    node.stop()
  }
})

it('allows revision-guarded retained deletion through a stopping launch fence', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ ok: true }))
  const node = new RemoteNodeClient({
    id: 'paired-node', name: 'Synthetic paired node', baseUrl: 'http://127.0.0.1:4317', token: 'fixture-node-token',
  }, undefined, undefined, new Set(['retained']))
  try {
    await expect(node.deleteRetainedSession('retained', '2026-12-20T08:00:00.000Z')).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledOnce()
  } finally {
    node.stop()
  }
})

it('does not fall back to legacy queued dispatch when the node lacks the confirmation route', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({}, { status: 404 }))
  const node = client('http://127.0.0.1:4317')
  const input = { expectedContent: '  original row\n', content: '  edited text\n' }
  try {
    await expect(async () => node.dispatchConfirmedQueuedPrompt('session', 'queued/id', input))
      .rejects.toMatchObject({ statusCode: 409 })
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      'http://127.0.0.1:4317/node-api/sessions/session/queue/queued%2Fid/dispatch/confirmed',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) }),
    )
  } finally {
    node.stop()
  }
})

it.each(['succeeds', 'fails'] as const)('holds one-shot alerts until a proven socket’s metadata read %s', async (outcome) => {
  const url = await listen((_request, response) => response.writeHead(500).end())
  const sockets = new WebSocketServer({ server: servers.at(-1)! })
  const info = { id: 'real-peer', name: 'Fictional node', version: 'test' }
  let release!: (response: Response) => void
  const check = new Promise<Response>((resolve) => { release = resolve })
  const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(check)
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: url, token: 'fixture-only',
  }, vi.fn(), info)
  const events = vi.fn()
  owner.on('event', events)
  try {
    const connected = once(sockets, 'connection')
    owner.connect()
    const [peer, request] = await connected
    expect(request.headers[NODE_EVENT_IDENTITY_HEADER]).toBe('1')
    peer.send(nodeEventIdentity(info.id))
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    const pong = once(peer, 'pong')
    const queued = [
      { type: 'error', message: 'First alert during verification' },
      { type: 'error', message: 'Second alert during verification' },
    ]
    for (const alert of queued) peer.send(JSON.stringify(alert))
    peer.ping()
    await pong
    expect(events).not.toHaveBeenCalled()
    expect(owner.online).toBe(false)
    if (outcome === 'fails') {
      const closed = once(peer, 'close')
      release(Response.json({ error: 'Synthetic metadata failure' }, { status: 503 }))
      await closed
      expect(events).not.toHaveBeenCalled()
      expect(owner.online).toBe(false)
      return
    }
    const online = once(owner, 'status')
    release(Response.json(info))
    expect(await online).toEqual([true])
    peer.send(JSON.stringify({ type: 'error', message: 'Verified event' }))
    await vi.waitFor(() => expect(events.mock.calls).toEqual([
      ...queued.map((alert) => [alert]), [{ type: 'error', message: 'Verified event' }],
    ]))
  } finally {
    release(Response.json(info))
    owner.stop()
    for (const socket of sockets.clients) socket.terminate()
    await new Promise<void>((resolve) => sockets.close(() => resolve()))
  }
})

it.each(['different peer', 'no proof'] as const)('refuses an event socket with %s even when HTTP identifies the intended peer', async (identity) => {
  const info = { id: 'real-peer', name: 'Fictional node', version: 'test' }
  const url = await listen((_request, response) => {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify(info))
  })
  const sockets = new WebSocketServer({ server: servers.at(-1)! })
  const mismatch = vi.fn(() => owner.stop())
  const warn = vi.fn()
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: url, token: 'fixture-only',
  }, mismatch, info, undefined, { warn })
  const events = vi.fn()
  owner.on('event', events)
  try {
    const connected = once(sockets, 'connection')
    owner.connect()
    const [peer] = await connected
    expect(await owner.getInfo()).toEqual(info)
    if (identity === 'different peer') {
      peer.send(nodeEventIdentity('other-fixture-peer'))
    }
    peer.send(JSON.stringify({ type: 'error', message: 'Synthetic event' }))
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ code: 1008 }),
      expect.stringContaining('event socket closed'),
    ))
    expect(events).not.toHaveBeenCalled()
    expect(owner.online).toBe(false)
    expect(mismatch).toHaveBeenCalledTimes(identity === 'different peer' ? 1 : 0)
    if (identity === 'different peer') {
      expect(warn.mock.invocationCallOrder[0]).toBeLessThan(mismatch.mock.invocationCallOrder[0])
    }
  } finally {
    owner.stop()
    for (const socket of sockets.clients) socket.terminate()
    await new Promise<void>((resolve) => sockets.close(() => resolve()))
  }
})

it.each([false, true])('uses verified HTTP-only recordings for legacy nodes only (socket identity: %s)', async (modern) => {
  const legacyInfo = { id: 'real-peer', name: 'Fictional node', version: 'test' }
  const info = modern ? { ...legacyInfo, eventSocketIdentity: 1 as const } : legacyInfo
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
    new URL(String(input)).pathname === '/node-api/info'
      ? Response.json(legacyInfo)
      : Response.json({ transcript: 'Synthetic recording', durationSeconds: 1 }))
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: 'http://fixture.invalid', token: 'fixture-only',
  }, vi.fn(), info)
  try {
    if (modern) {
      // Missing metadata on a later read must not downgrade a known modern peer.
      await owner.getInfo()
      fetch.mockClear()
      await expect(owner.transcribe('fixture.wav', 'audio/wav', Buffer.from('synthetic-audio'))).rejects.toMatchObject({
        statusCode: 503,
      })
      expect(fetch).not.toHaveBeenCalled()
    } else {
      await expect(owner.transcribe('fixture.wav', 'audio/wav', Buffer.from('synthetic-audio')))
        .resolves.toMatchObject({ transcript: 'Synthetic recording' })
      expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
        '/node-api/info', '/node-api/transcriptions',
      ])
    }
    expect(owner.online).toBe(false)
  } finally { owner.stop() }
})

it.each([false, true])('retries a failed startup probe before recording (modern node: %s)', async (modern) => {
  const info = {
    id: 'real-peer', name: 'Fictional node', version: 'test',
    ...(modern ? { eventSocketIdentity: 1 as const } : {}),
  }
  const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Synthetic startup failure'))
    .mockImplementation(async (input) => new URL(String(input)).pathname === '/node-api/info'
      ? Response.json(info)
      : Response.json({ transcript: 'Synthetic recording', durationSeconds: 1 }))
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: 'http://fixture.invalid', token: 'fixture-only',
  }, vi.fn())
  try {
    await expect(owner.getInfo()).rejects.toThrow('Synthetic startup failure')
    expect(owner.transcriptionViaHttp).toBeUndefined()
    const recording = owner.transcribe('fixture.wav', 'audio/wav', Buffer.from('synthetic-audio'))
    if (modern) await expect(recording).rejects.toMatchObject({ statusCode: 503 })
    else await expect(recording).resolves.toMatchObject({ transcript: 'Synthetic recording' })
    expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/node-api/info', '/node-api/info', ...(modern ? [] : ['/node-api/transcriptions']),
    ])
    expect(owner.online).toBe(false)
  } finally { owner.stop() }
})

it.each(['finishes', 'browser cancels'] as const)('lets a dispatched recording continue after its client retires until it %s', async (outcome) => {
  const info = { id: 'real-peer', name: 'Fictional node', version: 'test' }
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: 'http://fixture.invalid', token: 'fixture-only',
  }, vi.fn(), info)
  let dispatch!: (signal: AbortSignal) => void
  let finish!: (response: Response) => void
  const dispatched = new Promise<AbortSignal>((resolve) => { dispatch = resolve })
  const pending = new Promise<Response>((resolve) => { finish = resolve })
  const browser = new AbortController()
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (new URL(String(input)).pathname === '/node-api/info') return Response.json(info)
    dispatch(init!.signal!)
    return pending
  })
  const result = owner.transcribe('fixture.wav', 'audio/wav', Buffer.from('synthetic-audio'), browser.signal)
  const observed = result.catch((error: unknown) => error)
  try {
    const requestSignal = await dispatched
    owner.stop()
    expect(requestSignal.aborted).toBe(false)
    if (outcome === 'browser cancels') {
      browser.abort()
      expect(requestSignal.aborted).toBe(true)
    }
    finish(Response.json({ transcript: 'Synthetic recording', durationSeconds: 1 }))
    if (outcome === 'browser cancels') await expect(result).rejects.toMatchObject({ name: 'AbortError' })
    else await expect(result).resolves.toMatchObject({ transcript: 'Synthetic recording' })
  } finally {
    owner.stop()
    finish(Response.json({ transcript: 'Synthetic recording', durationSeconds: 1 }))
    await observed
  }
})

it('does not dispatch a recording when the client retires during the identity read', async () => {
  const info = { id: 'real-peer', name: 'Fictional node', version: 'test' }
  const owner = new RemoteNodeClient({
    id: 'hub-route', nodeId: info.id, name: info.name, baseUrl: 'http://fixture.invalid', token: 'fixture-only',
  }, vi.fn(), info)
  let finish!: (response: Response) => void
  const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
  const recording = owner.transcribe('fixture.wav', 'audio/wav', Buffer.from('synthetic-audio'))
  owner.stop()
  finish(Response.json(info))
  await expect(recording).rejects.toThrow()
  expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(['/node-api/info'])
})

it('rejects a node info response without a usable computer name', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({
    id: 'paired-node', name: null, version: 'test',
  }))
  const owner = client('http://fixture.invalid')
  try {
    await expect(owner.getInfo()).rejects.toMatchObject({ statusCode: 502 })
  } finally {
    owner.stop()
  }
})

describe('host telemetry request safety', () => {
  const info = { id: 'paired-node', name: 'Fictional node', version: '1.0.0', hostTelemetry: { version: 1, enabled: true } }

  it('classifies malformed capability JSON as invalid telemetry rather than a connection failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{not-json', {
      headers: { 'content-type': 'application/json' },
    }))
    await expect(client('http://fixture.invalid').hostTelemetryTarget()).rejects.toMatchObject({
      statusCode: 502, message: 'This computer returned invalid host telemetry', code: 'HOST_TELEMETRY_INVALID',
    })
  })

  it.each(['snapshot', 'history', 'processes'] as const)('keeps session connectivity online when a slow %s read times out', async (read) => {
    const url = await listen((_request, response) => { response.writeHead(500).end() })
    const sockets = new WebSocketServer({ server: servers.at(-1)! })
    sockets.on('connection', (socket) => socket.send(nodeEventIdentity(info.id)))
    const fetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json(info))
      .mockResolvedValueOnce(Response.json(info))
    const owner = client(url)
    try {
      const online = once(owner, 'status')
      owner.connect()
      expect(await online).toEqual([true])
      const target = await owner.hostTelemetryTarget()
      const status = vi.fn()
      owner.on('status', status)
      vi.useFakeTimers()
      const controller = new AbortController()
      vi.spyOn(AbortSignal, 'timeout').mockImplementationOnce((ms) => {
        setTimeout(() => controller.abort(new DOMException('Synthetic slow host read', 'TimeoutError')), ms)
        return controller.signal
      })
      fetch.mockImplementationOnce(async (_url, init) => new Promise((_resolve, reject) => {
        init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason), { once: true })
      }))
      const pending = expect(target[read]()).rejects.toMatchObject({ statusCode: 503 })
      await vi.advanceTimersByTimeAsync(5001)
      await pending
      expect(owner.online).toBe(true)
      expect(status).not.toHaveBeenCalled()
      fetch.mockResolvedValueOnce(Response.json({ session }))
      await expect(owner.getSession(session.id)).resolves.toEqual(session)
    } finally {
      vi.useRealTimers()
      owner.stop()
      for (const socket of sockets.clients) socket.terminate()
      await new Promise<void>((resolve) => sockets.close(() => resolve()))
    }
  })

  it('rejects malformed peer snapshots, history and inventories as upstream failures', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(info))
    const target = await client('http://fixture.invalid').hostTelemetryTarget()
    for (const read of [target.snapshot, target.history, target.processes]) {
      fetch.mockResolvedValueOnce(Response.json({ unexpected: 'fictional' }))
      await expect(read()).rejects.toMatchObject({ statusCode: 502, code: 'HOST_TELEMETRY_INVALID' })
    }
  })

  it('bounds every telemetry read, refuses redirects and authenticates without forwarding the token', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(info))
    const owner = client('http://fixture.invalid')
    const target = await owner.hostTelemetryTarget()
    fetch.mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: 'http://elsewhere.invalid' } }))
    const redirected = target.snapshot()
    await expect(redirected).rejects.toMatchObject({ statusCode: 502 })
    await expect(redirected).rejects.not.toHaveProperty('code')
    expect(fetch).toHaveBeenCalledTimes(2)
    const init = fetch.mock.calls[1][1]!
    expect(init.redirect).toBe('manual')
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer fixture-node-token')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    owner.stop()
    expect(init.signal!.aborted).toBe(true)
  })

  it('maps connection failures and sampler request timeouts to a retryable computer-unavailable state', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Synthetic disconnect'))
    const owner = client('http://fixture.invalid')
    const disconnected = owner.hostTelemetryTarget()
    await expect(disconnected).rejects.toMatchObject({ statusCode: 503 })
    await expect(disconnected).rejects.not.toHaveProperty('code')
    fetch.mockResolvedValueOnce(Response.json(info))
    const target = await owner.hostTelemetryTarget()
    fetch.mockRejectedValueOnce(new DOMException('Synthetic timeout', 'TimeoutError'))
    const timedOut = target.snapshot()
    await expect(timedOut).rejects.toMatchObject({ statusCode: 503 })
    await expect(timedOut).rejects.not.toHaveProperty('code')
    owner.stop()
  })
})

describe('launch identity response safety', () => {
  it.each([409, 500, 503])('propagates node cancellation refusal %s and blocks subsequent prompt dispatch', async (statusCode) => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ error: 'Synthetic fence refusal' }, { status: statusCode }))
    const owner = client('http://fixture.invalid')
    await expect(owner.cancelWithAck('session', 100)).rejects.toMatchObject({ statusCode })
    await expect(owner.sendMessage('session', { content: 'Must not dispatch', enqueue: true })).rejects.toMatchObject({ statusCode: 409 })
    await expect(owner.dispatchQueuedPrompt('session', 'queued', 'Must not dispatch')).rejects.toMatchObject({ statusCode: 409 })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('keeps dispatch blocked after a cancellation transport timeout', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new DOMException('Synthetic timeout', 'TimeoutError'))
    const owner = client('http://fixture.invalid')
    await expect(owner.cancelWithAck('session', 100)).resolves.toMatchObject({ outcome: 'unknown' })
    await expect(owner.sendMessage('session', { content: 'Must stay blocked', enqueue: true })).rejects.toMatchObject({ statusCode: 409 })
    await expect(owner.dispatchQueuedPrompt('session', 'queued', 'Must stay blocked')).rejects.toMatchObject({ statusCode: 409 })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('does not silently accept creation or delivery responses that omitted required identity evidence', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ session }))
    const owner = client('http://fixture.invalid')
    await expect(owner.createSession({ cwd: '/fixture', launchId: 'run' })).rejects.toMatchObject({
      statusCode: 502, uncertainDelivery: true,
    })
    fetch.mockResolvedValueOnce(Response.json({ session }))
    await expect(owner.sendMessage(session.id, { content: 'Root', deliveryId: 'root' })).rejects.toMatchObject({
      statusCode: 502, uncertainDelivery: true,
    })
    fetch.mockResolvedValueOnce(Response.json({ session }))
    await expect(owner.sendMessage(session.id, { content: 'Legacy message' })).resolves.toEqual(session)
  })

  it.each([
    {},
    { launch: { launchId: 'other', sessionId: 'session', receipts: [] } },
    { launch: { launchId: 'run', sessionId: 'session', receipts: [{ deliveryId: 'root', sessionId: 'other' }] } },
  ])('does not turn a malformed or mismatched reconciliation into absence (%j)', async (payload) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(payload))
    await expect(client('http://fixture.invalid').reconcileLaunch('run')).rejects.toThrow()
  })

  it('only treats an explicit null reconciliation as an unknown token', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ launch: null }))
    await expect(client('http://fixture.invalid').reconcileLaunch('run')).resolves.toBeUndefined()
  })

  it.each([
    {},
    { sessionId: 'other', outcome: 'stopped', checkedAt: '2026-11-14T06:00:00Z', scope: 'provider-owned' },
  ])('does not acknowledge termination on malformed or mismatched evidence (%j)', async (payload) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(payload))
    await expect(client('http://fixture.invalid').cancelWithAck('session', 100)).rejects.toMatchObject({ statusCode: 502 })
  })

  it('keeps transport failure unknown instead of reporting the work stopped', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Synthetic disconnect'))
    await expect(client('http://fixture.invalid').cancelWithAck('session', 100)).resolves.toMatchObject({
      sessionId: 'session', outcome: 'unknown',
    })
  })
})

describe('session Knowledge base requests', () => {
  it('encodes the session, authenticates the PUT, and returns the canonical path', async () => {
    const requests: Array<{
      path?: string
      method?: string
      authenticated: boolean
      body: string
    }> = []
    const node = await listen((request, response) => {
      let body = ''
      request.setEncoding('utf8')
      request.on('data', (chunk) => { body += chunk })
      request.on('end', () => {
        requests.push({
          path: request.url,
          method: request.method,
          authenticated:
            request.headers.authorization ===
            ['Bearer', 'fixture-node-token'].join(' '),
          body,
        })
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({
          path: '/srv/project/knowledge',
          confinementPath: '/srv/project',
        }))
      })
    })

    await expect(
      client(node).ensureSessionKnowledgeBase(
        'session/id',
        'docs/knowledge',
        true,
      ),
    ).resolves.toEqual({
      path: '/srv/project/knowledge',
      confinementPath: '/srv/project',
    })
    expect(requests).toEqual([{
      path: '/node-api/sessions/session%2Fid/knowledge-base',
      method: 'PUT',
      authenticated: true,
      body: JSON.stringify({ path: 'docs/knowledge', create: true }),
    }])
  })

  it('maps an unreachable paired owner to a retryable service error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new TypeError('PRIVATE_TRANSPORT_DETAIL'),
    )

    const error = await client(
      'http://fixture.invalid',
    ).ensureSessionKnowledgeBase(
      'session',
      'knowledge',
      true,
    ).catch((caught: unknown) => caught)
    expect(error).toMatchObject({
      statusCode: 503,
      message: expect.not.stringContaining('PRIVATE_TRANSPORT_DETAIL'),
    })
    expect(error).not.toHaveProperty('uncertainDelivery')
  })

  it('maps an owner HTTP 503 to a non-submission service error', async () => {
    const node = await listen((_request, response) => {
      response.writeHead(503, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ error: 'PRIVATE_NODE_DETAIL' }))
    })

    const error = await client(node).ensureSessionKnowledgeBase(
      'session',
      'knowledge',
      true,
    ).catch((caught: unknown) => caught)

    expect(error).toMatchObject({
      statusCode: 503,
      message: expect.not.stringContaining('PRIVATE_NODE_DETAIL'),
    })
    expect(error).not.toHaveProperty('uncertainDelivery')
  })
})

describe('session Knowledge read confinement', () => {
  it('sends the original session cwd with every paired-node read', async () => {
    const paths: string[] = []
    const node = await listen((request, response) => {
      paths.push(request.url ?? '')
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify(
        request.url?.includes('/file?')
          ? {
              name: 'note.md',
              path: 'note.md',
              kind: 'markdown',
              mimeType: 'text/plain; charset=utf-8',
              size: 4,
              content: 'note',
              confinementApplied: true,
            }
          : { path: '.', entries: [], confinementApplied: true },
      ))
    })
    const remote = client(node)

    await remote.listKnowledge(
      '/srv/project/knowledge',
      '.',
      '/srv/project',
    )
    await remote.readKnowledgeFile(
      '/srv/project/knowledge',
      'note.md',
      '/srv/project',
    )

    expect(paths).toEqual([
      '/node-api/knowledge/entries?root=%2Fsrv%2Fproject%2Fknowledge&path=.&confinement=%2Fsrv%2Fproject',
      '/node-api/knowledge/file?root=%2Fsrv%2Fproject%2Fknowledge&path=note.md&confinement=%2Fsrv%2Fproject',
    ])
  })

  it.each(['list', 'file'] as const)(
    'rejects a confined %s response from a node that did not enforce it',
    async (operation) => {
      const node = await listen((request, response) => {
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify(
          request.url?.includes('/file?')
            ? {
                name: 'private.md',
                path: 'private.md',
                kind: 'markdown',
                mimeType: 'text/plain; charset=utf-8',
                size: 7,
                content: 'private',
              }
            : { path: '.', entries: [] },
        ))
      })
      const remote = client(node)

      const reading = operation === 'list'
        ? remote.listKnowledge('/srv/project/knowledge', '.', '/srv/project')
        : remote.readKnowledgeFile(
            '/srv/project/knowledge',
            'private.md',
            '/srv/project',
          )

      await expect(reading).rejects.toMatchObject({ statusCode: 409 })
    },
  )
})

describe('read-only remote resource requests', () => {
  it.each([true, false])('requests archived snapshot metadata only from retention-capable nodes (%s)', async (retention) => {
    const paths: string[] = []
    const node = await listen((request, response) => {
      paths.push(request.url ?? '')
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ sessions: [] }))
    })

    const remote = client(node)
    vi.spyOn(remote, 'providers', 'get').mockReturnValue([{
      id: 'copilot', name: 'Copilot', available: true, terminalBacked: true,
      supportsSessionRetention: retention,
    }])
    await remote.listSessions()
    expect(paths).toEqual([retention ? '/node-api/sessions?includeArchived=1' : '/node-api/sessions'])
  })

  const snapshot = {
    sessionId: 'remote/session', provider: 'claude', scope: 'session', capturedAt: '2026-09-05T10:00:00.000Z',
  }

  it.each([307, 308])('preserves a trusted HTTP %i redirect diagnostic for resource reads', async (statusCode) => {
    let redirected = 0
    const node = await listen((request, response) => {
      if (request.url?.startsWith('/redirect-target')) {
        redirected += 1
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end('{}')
      } else {
        response.writeHead(statusCode, { location: '/redirect-target?secret=PRIVATE_LOCATION' })
        response.end('PRIVATE_REDIRECT_BODY')
      }
    })
    const error = await client(node).listSkills('remote/session', 'claude').catch((value: unknown) => value)
    expect(error).toMatchObject({
      statusCode: 502,
      message: expect.stringContaining(`HTTP ${statusCode} redirect`),
    })
    expect(String(error)).toContain('final node URL')
    expect(String(error)).not.toContain('PRIVATE')
    expect(redirected).toBe(0)
  })

  it('encodes the session identity, authenticates GETs, and strips arbitrary metadata', async () => {
    const requests: { path?: string; method?: string; authenticated: boolean }[] = []
    const node = await listen((request, response) => {
      requests.push({ path: request.url, method: request.method, authenticated: request.headers.authorization === 'Bearer fixture-node-token' })
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({
        ...snapshot, computerId: 'PRIVATE_COMPUTER', env: { TOKEN: 'PRIVATE_ENV' },
        host: { fullConfig: { command: 'PRIVATE_COMMAND' } }, message: 'PRIVATE_ERROR',
        ...(request.url?.endsWith('/skills')
          ? { skills: [{ name: 'review', path: 'PRIVATE_PATH', description: 'Safe summary' }] }
          : { servers: [{ name: 'docs', status: 'failed', error: 'PRIVATE_ERROR', config: { url: 'PRIVATE_URL' } }] }),
      }))
    })
    const remote = client(node)
    const skills = await remote.listSkills('remote/session', 'claude')
    const mcp = await remote.listMcpServers('remote/session', 'claude')
    expect(JSON.stringify({ skills, mcp })).not.toContain('PRIVATE')
    expect(skills.skills).toMatchObject([{ name: 'review', description: 'Safe summary' }])
    expect(mcp.servers).toMatchObject([{ name: 'docs', status: 'failed' }])
    expect(requests).toEqual([
      { path: '/node-api/sessions/remote%2Fsession/skills', method: 'GET', authenticated: true },
      { path: '/node-api/sessions/remote%2Fsession/mcp', method: 'GET', authenticated: true },
    ])
  })

  it.each([401, 403, 404, 409, 500, 503])('never relays raw peer HTTP %i diagnostics', async (statusCode) => {
    const node = await listen((_request, response) => {
      response.writeHead(statusCode, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ error: 'PRIVATE_AUTH_HEADER_AND_URL' }))
    })
    const error = await client(node).listSkills('remote/session', 'claude').catch((error: unknown) => error)
    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).not.toContain('PRIVATE')
  })

  it('validates the returned provider and refuses all requests after stopping', async () => {
    let requests = 0
    const node = await listen((_request, response) => {
      requests += 1
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ ...snapshot, provider: 'copilot', skills: [] }))
    })
    const remote = client(node)
    await expect(remote.listSkills('remote/session', 'claude')).rejects.toMatchObject({ statusCode: 502 })
    remote.stop()
    await expect(remote.listMcpServers('remote/session', 'claude')).rejects.toMatchObject({ statusCode: 503 })
    expect(requests).toBe(1)
  })
})

describe('paired-node redirect isolation', () => {
  it('keeps startup-capable mutations alive for both readiness budgets without extending polls', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify({ session, sessions: [] }), {
        headers: { 'content-type': 'application/json' },
      }))
    const remote = client('http://fixture.invalid')
    for (const operation of [
      () => remote.createSession({ cwd: '/fixture', provider: 'copilot', terminalBacked: true }),
      () => remote.activateSession('fixture'),
      () => remote.clearConversation('fixture'),
      () => remote.restartSession('fixture'),
      () => remote.moveToTerminal('fixture'),
      () => remote.sendMessage('fixture', { content: 'Startup admission' }),
      () => remote.executeCommand('fixture', { command: '/usage' }),
    ]) {
      await operation()
      expect(timeout).toHaveBeenLastCalledWith(TERMINAL_REQUEST_TIMEOUT_MS)
    }
    expect(TERMINAL_REQUEST_TIMEOUT_MS).toBeGreaterThan(2 * TERMINAL_STARTUP_TIMEOUT_MS)
    await remote.listSessions()
    expect(timeout).toHaveBeenLastCalledWith(15_000)
  })

  it.each([307, 308])('keeps redirected queued delivery unknown without touching the hub after HTTP %i', async (status) => {
    let localMutations = 0
    const target = await listen((request, response) => {
      request.resume()
      localMutations += 1
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ session }))
    })
    let attempts = 0
    const node = await listen((request, response) => {
      attempts += 1
      request.resume()
      request.on('end', () => {
        response.writeHead(status, { location: `${target}/api/computers/hub/sessions/local/messages` })
        response.end()
      })
    })

    const result = await client(node).dispatchQueuedPrompt('remote-session', 'queued', 'Only for the node')
    expect(localMutations).toBe(0)
    expect(attempts).toBe(1)
    expect(result).toMatchObject({ outcome: 'uncertain', promptId: 'queued', delivery: 'unknown' })
    expect(result.attemptId).toBeUndefined()
  })

  it.each([false, true])('preserves paired-node delivery uncertainty=%s', async (uncertainDelivery) => {
    const node = await listen((request, response) => {
      request.resume()
      request.on('end', () => {
        response.writeHead(409, { 'content-type': 'application/json' })
        response.end(JSON.stringify({
          error: 'Synthetic node refusal',
          terminalDraftConflict: true,
          uncertainDelivery,
        }))
      })
    })

    await expect(client(node).sendMessage('remote-session', { content: 'Direct request' }))
      .rejects.toMatchObject({
        statusCode: 409,
        terminalDraftConflict: true,
        uncertainDelivery,
        message: 'Synthetic node refusal',
      })
  })

  it('keeps a legacy paired-node HTTP 409 conservative', async () => {
    const node = await listen((request, response) => {
      request.resume()
      request.on('end', () => {
        response.writeHead(409, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ error: 'Legacy node conflict' }))
      })
    })
    await expect(client(node).sendMessage('remote-session', { content: 'Direct request' }))
      .rejects.toMatchObject({
        statusCode: 409,
        uncertainDelivery: true,
        message: 'Legacy node conflict',
      })
  })

  it.each([307, 308])('does not replay a POST into a hub-local route after HTTP %i', async (status) => {
    const mutations: { url?: string; body: string }[] = []
    const target = await listen((request, response) => {
      const chunks: Buffer[] = []
      request.on('data', (chunk: Buffer) => chunks.push(chunk))
      request.on('end', () => {
        mutations.push({ url: request.url, body: Buffer.concat(chunks).toString() })
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ session }))
      })
    })
    const nodeRequests: { path?: string; body: string }[] = []
    const node = await listen((request, response) => {
      const chunks: Buffer[] = []
      request.on('data', (chunk: Buffer) => chunks.push(chunk))
      request.on('end', () => {
        nodeRequests.push({ path: request.url, body: Buffer.concat(chunks).toString() })
        response.writeHead(status, { location: `${target}/api/computers/hub/sessions/local/messages` })
        response.end()
      })
    })
    const remote = client(node)
    const input = { content: 'This belongs only to the paired node', enqueue: false }
    const result = await remote.sendMessage('remote-session', input).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(mutations).toEqual([])
    expect(result).toMatchObject({
      name: 'RemoteNodeRedirectError',
      statusCode: 502,
      message: expect.stringContaining(`HTTP ${status} redirect`),
    })
    expect(String(result)).toContain('final node URL')
    expect(nodeRequests).toEqual([{
      path: '/node-api/sessions/remote-session/messages', body: JSON.stringify(input),
    }])
    expect(remote.online).toBe(false)
  })

  it.each([307, 308])('does not forward binary upload data after HTTP %i', async (status) => {
    const leaked: Buffer[] = []
    const target = await listen((request, response) => {
      request.on('data', (chunk: Buffer) => leaked.push(chunk))
      request.on('end', () => {
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ file: { name: 'fixture.txt', path: '/fixture', size: 16 } }))
      })
    })
    const received: Buffer[] = []
    let requests = 0
    const node = await listen((request, response) => {
      requests += 1
      request.on('data', (chunk: Buffer) => received.push(chunk))
      request.on('end', () => {
        response.writeHead(status, { location: `${target}/upload` })
        response.end()
      })
    })
    const bytes = Buffer.from('Synthetic private attachment')
    const result = await client(node).uploadFile('remote-session', 'fixture.txt', bytes).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(leaked).toEqual([])
    expect(result).toMatchObject({
      name: 'RemoteNodeRedirectError',
      statusCode: 502,
      message: expect.stringContaining(`HTTP ${status} redirect`),
    })
    expect(Buffer.concat(received)).toEqual(bytes)
    expect(requests).toBe(1)
  })

  it.each([301, 302, 303, 307, 308])('refuses same-origin information redirects after HTTP %i', async (status) => {
    const requests: (string | undefined)[] = []
    const node = await listen((request, response) => {
      requests.push(request.url)
      if (request.url === '/node-api/info') {
        response.writeHead(status, { location: '/redirected-info' })
        response.end()
      } else {
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ id: 'paired-node', name: 'Redirected node', version: '1.0.0' }))
      }
    })

    await expect(client(node).getInfo()).rejects.toMatchObject({
      name: 'RemoteNodeRedirectError',
      statusCode: 502,
      message: expect.stringContaining(`HTTP ${status} redirect`),
    })
    expect(requests).toEqual(['/node-api/info'])
  })

  it('reports a redirect even when its Location header is missing', async () => {
    const node = await listen((_request, response) => {
      response.writeHead(307)
      response.end('A redirect without a destination')
    })
    await expect(client(node).getInfo()).rejects.toMatchObject({
      name: 'RemoteNodeRedirectError',
      statusCode: 502,
      message: expect.stringContaining('HTTP 307 redirect'),
    })
  })

  it('keeps the redirect reason when cancelling its unread body fails', async () => {
    const cleanupError = new Error('Synthetic body cancellation failure')
    const cancel = vi.fn(async () => { throw cleanupError })
    const response = new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"error":"Untrusted redirect body"}'))
        controller.close()
      },
      cancel,
    }), { status: 308, headers: { location: 'https://example.invalid/private?secret=do-not-display' } })
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const result = await client('http://fixture.invalid').getInfo().then(
      () => undefined,
      (error: unknown) => error,
    )
    expect(result).toMatchObject({
      name: 'RemoteNodeRedirectError',
      statusCode: 502,
      message: expect.stringContaining('HTTP 308 redirect'),
      cause: cleanupError,
    })
    expect(String(result)).not.toContain('do-not-display')
    expect(String(result)).not.toContain('Untrusted redirect body')
    expect(cancel).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledWith(
      'http://fixture.invalid/node-api/info',
      expect.objectContaining({ redirect: 'manual' }),
    )
  })

  it('preserves direct authenticated requests without redirecting or retrying', async () => {
    const received: { path?: string; authorization?: string; body: string }[] = []
    const node = await listen((request, response) => {
      const chunks: Buffer[] = []
      request.on('data', (chunk: Buffer) => chunks.push(chunk))
      request.on('end', () => {
        received.push({
          path: request.url, authorization: request.headers.authorization,
          body: Buffer.concat(chunks).toString(),
        })
        response.writeHead(200, { 'content-type': 'application/json' })
        response.end(JSON.stringify({ session }))
      })
    })
    const remote = client(node)
    await expect(remote.sendMessage('remote-session', { content: 'Direct request' })).resolves.toEqual(session)
    expect(received).toEqual([{
      path: '/node-api/sessions/remote-session/messages',
      authorization: 'Bearer fixture-node-token',
      body: JSON.stringify({ content: 'Direct request' }),
    }])
    expect(remote.online).toBe(false)
  })
})
