import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cancelBackgroundTask,
  createOracleVoiceTicket,
  createSession,
  dispatchQueuedPrompt,
  executeCommand,
  fetchSettingsProfile,
  fetchHubFeatureFlags,
  fetchLastOpenedSession,
  getOracleVoiceCapabilities,
  probeHubConnection,
  importSettingsProfile,
  saveLastOpenedSession,
  saveSettingsChanges,
  getProviderRuntimeOptions,
  getActivityDetail,
  getSession,
  getSessionKnowledgeRoot,
  readSessionMessages,
  sessionReadInFlight,
  getRuntimeOptions,
  getTranscriptionOwner,
  HUB_SNAPSHOT_TIMEOUT_MS,
  listBackgroundTasks,
  readBackgroundTask,
  listComputers,
  listHistory,
  listKnowledgeEntries,
  listSessionListing,
  listSessionMcpServers,
  listSessionSkills,
  manageTranscriptionModel,
  removeComputer,
  removeQueuedPrompt,
  fetchSessionCategories,
  forkSession,
  saveSessionCategoryChange,
  removeManagerFile,
  readKnowledgeFile,
  request,
  refreshPushDevice,
  sendMessage,
  sendTestPushNotification,
  transcribeAudio,
  updatePushDevice,
  uploadManagerFile,
  uploadSessionFile,
  validateSessionDirectory,
} from './api'
import {
  HubSignInExpiredError,
  hubSignInExpired,
  setHubSignInExpired,
} from './hub-sign-in'
import {
  currentSessionEventSequence,
  nextSessionEventSequence,
  sessionResponseStartedAt,
} from './session-response-order'
import { isNoAnswerMessage } from './connection-cause'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('API request headers', () => {
  it('pins session creation, held messages and held commands without changing their JSON bodies', async () => {
    const fetchMock = vi.fn((_path: string, _init?: RequestInit) =>
      Promise.resolve(Response.json({ session: {} })))
    vi.stubGlobal('fetch', fetchMock)
    const create = { cwd: '/fictional/project' }
    const message = { content: 'Fictional held prompt', enqueue: true }
    const command = { command: '/fictional' }
    const generation = 'previous-pairing'
    await createSession('node', create, generation)
    await sendMessage('node', 'session', message, generation)
    await executeCommand('node', 'session', command, generation)
    await sendMessage('node', 'session', message)
    expect(fetchMock.mock.calls.map(([path, init]) => [
      path, new Headers(init?.headers).get('x-agentic-remote-pairing-generation'), JSON.parse(String(init?.body)),
    ])).toEqual([
      ['/api/computers/node/sessions', generation, create],
      ['/api/computers/node/sessions/session/messages', generation, message],
      ['/api/computers/node/sessions/session/commands', generation, command],
      ['/api/computers/node/sessions/session/messages', null, message],
    ])
  })

  it('reads authoritative hub feature booleans without caching', async () => {
    const flags = { notificationCenter: true, hostMonitor: false, scheduler: false }
    const fetchMock = vi.fn(async () => Response.json({ hubFlags: flags }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchHubFeatureFlags()).resolves.toEqual(flags)
    expect(fetchMock).toHaveBeenCalledWith('/api/features', expect.objectContaining({ cache: 'no-store' }))
  })

  it.each([undefined, null, {}, { notificationCenter: 'on', hostMonitor: false, scheduler: false }])(
    'rejects malformed hub feature state %j instead of enabling a preview',
    async (hubFlags) => {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json({ hubFlags })))
      await expect(fetchHubFeatureFlags()).rejects.toThrow('invalid feature flags')
    },
  )

  it('removes an Oracle upload successfully with an empty 204 response', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(removeManagerFile('upload-id')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/manager/files/upload-id',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('sends JSON content types for void push-management requests', async () => {
    const fetchMock = vi.fn(async (
      _input: RequestInfo | URL,
      _init?: RequestInit,
    ) => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    const subscription = {
      endpoint: 'https://push.example.test/device',
      expirationTime: null,
      keys: { p256dh: 'public-key', auth: 'auth-key' },
    }

    await updatePushDevice('management-id', { label: 'Desk browser' })
    await updatePushDevice('management-id', { generic: true })
    await refreshPushDevice('management-id', 'a'.repeat(43), subscription)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    for (const [, init] of fetchMock.mock.calls) {
      expect(new Headers(init?.headers).get('content-type')).toBe('application/json')
    }
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: 'PATCH',
      body: JSON.stringify({ label: 'Desk browser' }),
    })
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      method: 'PATCH', body: JSON.stringify({ generic: true }),
    })
    expect(fetchMock.mock.calls[2]?.[1]).toMatchObject({
      method: 'POST', body: JSON.stringify({ grant: 'a'.repeat(43), subscription }),
    })
  })

  it('bounds a stalled Oracle upload DELETE while preserving sign-in expiry errors', async () => {
    vi.useFakeTimers()
    let signal: AbortSignal | undefined
    const fetchMock = vi.fn((_path: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      signal = init?.signal ?? undefined
      signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
    }))
    vi.stubGlobal('fetch', fetchMock)
    const outcome = removeManagerFile('stalled').catch((error: unknown) => error)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(signal?.aborted).toBe(true)
    expect(await outcome).toMatchObject({ message: expect.stringMatching(/timed out/i) })
    expect(vi.getTimerCount()).toBe(0)

    fetchMock.mockResolvedValueOnce(new Response(null, {
      status: 401, headers: { 'www-authenticate': 'Bearer' },
    }))
    try {
      await expect(removeManagerFile('expired')).rejects.toBeInstanceOf(HubSignInExpiredError)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      setHubSignInExpired(false)
    }
  })

  it('requests passive session detail without activating it', async () => {
    const fetchMock = vi.fn(async () => Response.json({
      session: { id: 'session' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getSession(
      'computer',
      'session',
      undefined,
      { passive: true },
    )).resolves.toEqual({ id: 'session' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/computers/computer/sessions/session?passive=1&window=500',
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('asks for a window of each transcript, and pages what came before it', async () => {
    const fetchMock = vi.fn(async (path: string) => Response.json(path.includes('/messages')
      ? { messages: [], messagesStart: 0, messagesTotal: 3 }
      : { session: { id: 'session' } }))
    vi.stubGlobal('fetch', fetchMock)

    await getSession('computer', 'session')
    await expect(readSessionMessages('computer', 'session', { before: 2, beforeId: 'm/2', limit: 500 }))
      .resolves.toEqual({ messages: [], messagesStart: 0, messagesTotal: 3 })
    await sendMessage('computer', 'session', { content: 'hi' }).catch(() => undefined)

    const [[opened, openInit], [paged, pageInit], [, sendInit]] = fetchMock.mock.calls as unknown as [string, RequestInit][]
    expect(opened).toBe('/api/computers/computer/sessions/session?window=500')
    expect(paged).toBe('/api/computers/computer/sessions/session/messages?before=2&beforeId=m%2F2&limit=500')
    expect(pageInit).toMatchObject({ cache: 'no-store' })
    // Every hub request says how much of a transcript the browser holds, so a
    // change answers with a window too.
    for (const init of [openInit, pageInit, sendInit]) {
      expect(new Headers(init.headers).get('x-transcript-window')).toBe('500')
    }
  })

  it('says which sessions are being read until their answers arrive', async () => {
    let answer: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => {
      answer = resolve
    })))
    const reading = getSession('computer', 'session', undefined, { passive: true })
    expect(sessionReadInFlight('computer', 'session')).toBe(true)
    expect(sessionReadInFlight('computer', 'other')).toBe(false)
    answer(Response.json({ session: { id: 'session' } }))
    await reading
    expect(sessionReadInFlight('computer', 'session')).toBe(false)

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Gone' }, { status: 404 })))
    await expect(getSession('computer', 'session')).rejects.toThrow()
    expect(sessionReadInFlight('computer', 'session')).toBe(false)
  })

  it('requests no-store Oracle voice capabilities', async () => {
    const capability = {
      protocol: 2,
      available: true,
      computerId: 'development',
      computerName: 'Development',
      sampleRate: 16_000,
      playbackSampleRate: 22_050,
      languages: ['en'],
      sttProfile: 'sherpa-streaming',
      ttsVoice: 'kitten-nano',
      resourceClass: 'low',
      limits: {
        maxFrameBytes: 64_000,
        maxQueueBytes: 256_000,
        maxUtteranceMs: 60_000,
      },
    }
    const fetchMock = vi.fn(async () => Response.json(capability))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getOracleVoiceCapabilities()).resolves.toEqual(capability)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/oracle-voice/capabilities',
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('requests a no-store Oracle voice ticket', async () => {
    const ticket = {
      ticket: 'voice-ticket',
      expiresAt: '2026-10-16T00:00:30Z',
    }
    const fetchMock = vi.fn(async () => Response.json(ticket))
    vi.stubGlobal('fetch', fetchMock)

    await expect(createOracleVoiceTicket()).resolves.toEqual(ticket)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/oracle-voice/tickets',
      expect.objectContaining({ method: 'POST', cache: 'no-store' }),
    )
  })

  it('takes a fork refusal as definite unless the hub says the fork may have been made', async () => {
    const input = { title: 'Try a cache', workspace: 'same-folder' as const }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Open a Copilot session before forking it.' }, { status: 409 })))
    await expect(forkSession('computer', 'session', input)).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'Computer pairing changed while creating the session.', uncertainDelivery: true,
    }, { status: 409 })))
    await expect(forkSession('computer', 'session', input)).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
    // A body cut short may have said so.
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":"Computer pairing chan', { status: 409 })))
    await expect(forkSession('computer', 'session', input)).rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
    vi.stubGlobal('fetch', vi.fn(async () => new Response('upstream unavailable', { status: 502 })))
    await expect(forkSession('computer', 'session', input)).rejects.toMatchObject({ statusCode: 502, uncertainDelivery: true })
  })

  it.each([502, 503, 504])('marks a gateway %i as retryable for hub reads only', async (status) => {
    const fetch = vi.fn(async () => new Response('upstream unavailable', { status }))
    vi.stubGlobal('fetch', fetch)

    await expect(listComputers()).rejects.toMatchObject({
      statusCode: status,
      hubReadUnavailable: true,
    })
    await expect(sendMessage('computer', 'session', { content: 'Do not replay this' }))
      .rejects.toMatchObject({ statusCode: status, uncertainDelivery: true })
    const write = await request('/api/computers', { method: 'POST' }).catch((error: unknown) => error)
    expect(write).not.toHaveProperty('hubReadUnavailable')
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it.each([502, 503, 504])('recognizes a JSON gateway %i as retryable on refresh', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'Upstream unavailable',
    }, { status })))
    await expect(listComputers()).rejects.toMatchObject({ statusCode: status, hubReadUnavailable: true })
  })

  it('keeps actionable errors from a healthy hub out of restart recovery', async () => {
    const message = 'Workshop returned an HTTP 301 redirect. Configure the final node URL; redirects are not followed.'
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: message, uncertainDelivery: false,
    }, { status: 502 })))
    const redirect = await listComputers().catch((error: unknown) => error)
    expect(redirect).toMatchObject({ statusCode: 502, message, uncertainDelivery: false })
    expect(redirect).not.toHaveProperty('hubReadUnavailable')

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Session is unavailable.' }, {
      status: 503, headers: { 'x-agentic-remote-hub-error': '1' },
    })))
    const unavailable = await listComputers().catch((error: unknown) => error)
    expect(unavailable).toMatchObject({ statusCode: 503, message: 'Session is unavailable.' })
    expect(unavailable).not.toHaveProperty('hubReadUnavailable')
  })

  it('does not classify other read errors as a restarting hub', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: 'Ordinary refusal' }, { status: 500 })),
    )

    const failure = await listComputers().catch((error: unknown) => error)
    expect(failure).toMatchObject({ statusCode: 500, message: 'Ordinary refusal' })
    expect(failure).not.toHaveProperty('hubReadUnavailable')
  })

  it.each([
    ['HOST_TELEMETRY_INVALID', 'HOST_TELEMETRY_INVALID'],
    [undefined, undefined],
    [502, undefined],
    [null, undefined],
  ])('preserves only string error codes from HTTP responses (%j)', async (code, expectedCode) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'This computer returned invalid host telemetry', code, uncertainDelivery: false,
    }, { status: 502 })))
    const failure = request('/api/computers/studio/host')
    await expect(failure).rejects.toMatchObject({
      statusCode: 502, message: 'This computer returned invalid host telemetry', uncertainDelivery: false,
      ...(expectedCode === undefined ? {} : { code: expectedCode }),
    })
    // A missing or non-string server code leaves no `code` property at all.
    if (expectedCode === undefined) await expect(failure).rejects.not.toHaveProperty('code')
  })

  it('bounds the initial hub snapshot instead of loading forever', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn((_path: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(init.signal?.reason),
            { once: true },
          )
        })),
    )

    const result = expect(listSessionListing()).rejects.toThrow(
      'Agentic Remote did not answer within 15 seconds. Check the hub service and tunnel, then retry.',
    )
    await vi.advanceTimersByTimeAsync(HUB_SNAPSHOT_TIMEOUT_MS)
    await result
  })

  it('does not advise retrying a non-JSON write with an unknown outcome', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream unavailable', { status: 502 })),
    )

    await expect(sendMessage('computer', 'session', { content: 'hello' }))
      .rejects.toMatchObject({
        statusCode: 502,
        uncertainDelivery: true,
        message: expect.stringContaining('the request outcome is unknown'),
      })
  })

  it.each(['detail', 'listing', 'history', 'queue envelope'] as const)(
    'retains request-start provenance through serialized %s responses without wire changes',
    async (surface) => {
      const session = { id: 'session', computerId: 'computer', revision: 6, messages: [] }
      const body = surface === 'listing' || surface === 'history'
        ? { sessions: [session], answeredComputerIds: ['computer'] }
        : { session, prompt: { id: 'queue', content: 'Queued work', createdAt: '' } }
      const bytes = JSON.stringify(body)
      let release!: (response: Response) => void
      vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { release = resolve })))
      const startedAt = currentSessionEventSequence()
      const pending = surface === 'detail' ? getSession('computer', 'session')
        : surface === 'listing' ? listSessionListing()
        : surface === 'history' ? listHistory()
        : removeQueuedPrompt('computer', 'session', 'queue')
      const eventAt = nextSessionEventSequence()
      release(new Response(bytes, { status: 200 }))
      const result = await pending
      const entries = Array.isArray(result) ? result
        : 'sessions' in result ? result.sessions
        : 'session' in result ? [result.session]
        : [result]
      expect(entries).toHaveLength(1)
      expect(entries[0]).toEqual(session)
      expect(sessionResponseStartedAt(entries[0])).toBe(startedAt)
      expect(startedAt).toBeLessThan(eventAt)
      expect(Object.keys(entries[0])).toEqual(Object.keys(session))
    },
  )

  it.each([false, true])('preserves the submission token and accepted=%s receipt from HTTP errors', async (accepted) => {
    const submission = { sessionId: 'replacement', failedAt: 'resend:current-token', accepted }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: accepted ? 'Already delivered; bookkeeping failed' : 'Check the current recovery',
      submission,
    }, { status: 409 })))
    await expect(sendMessage('computer', 'session', { content: 'recovered', acknowledgesFailure: 'old' }))
      .rejects.toMatchObject({ statusCode: 409, submission })
  })

  it.each([
    [409, false],
    [409, true],
    [500, false],
    [500, true],
  ] as const)('preserves explicit HTTP %i delivery uncertainty=%s', async (status, uncertainDelivery) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'Synthetic request failure',
      uncertainDelivery,
    }, { status })))
    await expect(sendMessage('computer', 'session', { content: 'hello' }))
      .rejects.toMatchObject({ statusCode: status, uncertainDelivery })
  })

  it('preserves a typed terminal draft conflict from HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'Terminal text is blocking this message',
      terminalDraftConflict: true,
      uncertainDelivery: false,
    }, { status: 409 })))

    await expect(sendMessage('computer', 'session', { content: 'hello' }))
      .rejects.toMatchObject({
        statusCode: 409,
        terminalDraftConflict: true,
        uncertainDelivery: false,
      })
  })

  it.each([
    [400, false],
    [409, true],
    [500, true],
  ] as const)('infers legacy HTTP %i delivery uncertainty=%s', async (status, uncertainDelivery) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'Legacy request failure',
    }, { status })))
    await expect(sendMessage('computer', 'session', { content: 'hello' }))
      .rejects.toMatchObject({ statusCode: status, uncertainDelivery })
  })

  it('does not trust malformed receipt fields or expose an internal server message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      statusCode: 500, error: 'Internal Server Error', message: 'private exception details',
      submission: { sessionId: 'session', failedAt: 'token', accepted: 'true' },
    }, { status: 500 })))
    await expect(sendMessage('computer', 'session', { content: 'recovered' }))
      .rejects.toMatchObject({ message: 'Internal Server Error', statusCode: 500, submission: undefined })
  })

  it('forwards a bounded queue-check signal without using a cached session snapshot', async () => {
    const controller = new AbortController()
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      expect(init?.signal).toBe(controller.signal)
      expect(init?.cache).toBe('no-store')
      return Response.json({ session: { id: 'session' } })
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(getSession('computer', 'session', controller.signal)).resolves.toEqual({ id: 'session' })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('requests fresh provider and session model catalogs without browser caching', async () => {
    const fetchMock = vi.fn(async () => Response.json({ models: [] }))
    vi.stubGlobal('fetch', fetchMock)

    await getProviderRuntimeOptions('computer', 'copilot')
    await getRuntimeOptions('computer', 'session')

    expect(fetchMock.mock.calls).toEqual([
      [
        '/api/computers/computer/providers/copilot/runtime',
        expect.objectContaining({ cache: 'no-store' }),
      ],
      [
        '/api/computers/computer/sessions/session/runtime',
        expect.objectContaining({ cache: 'no-store' }),
      ],
    ])
  })

  it('adds a nested base only to scoped Knowledge reads', async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL) => Response.json({
      path: '.',
      entries: [],
      name: 'README.md',
      kind: 'markdown',
      mimeType: 'text/markdown',
      size: 0,
    }))
    vi.stubGlobal('fetch', fetchMock)

    await listKnowledgeEntries('projects', '.', 'agentic-remote/docs')
    await readKnowledgeFile('projects', 'README.md', 'agentic-remote/docs')
    await listKnowledgeEntries('projects')

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/knowledge/roots/projects/entries?path=.&basePath=agentic-remote%2Fdocs',
      '/api/knowledge/roots/projects/file?path=README.md&basePath=agentic-remote%2Fdocs',
      '/api/knowledge/roots/projects/entries?path=.',
    ])
  })

  describe('session resource reads', () => {
    const metadata = {
      computerId: 'computer', sessionId: 'session', provider: 'copilot',
      scope: 'session', capturedAt: '2026-09-05T00:00:00.000Z',
    }

    it('uses read-only uncached requests with the caller cancellation signal', async () => {
      const controller = new AbortController()
      const payload = {
        ...metadata, computerId: 'computer/one', sessionId: 'session/one',
        skills: [{ name: 'review', description: 'Review code', source: 'project' }],
      }
      const fetch = vi.fn(async (_url: string, _init?: RequestInit) => Response.json(payload))
      vi.stubGlobal('fetch', fetch)
      await expect(listSessionSkills('computer/one', 'session/one', 'copilot', controller.signal))
        .resolves.toMatchObject(payload)
      expect(fetch).toHaveBeenCalledExactlyOnceWith(
        '/api/computers/computer%2Fone/sessions/session%2Fone/skills',
        expect.objectContaining({ cache: 'no-store', signal: controller.signal }),
      )
      expect(fetch.mock.calls[0][1]?.method).toBeUndefined()
      expect(fetch.mock.calls[0][1]?.body).toBeUndefined()
    })

    it('strips unsolicited MCP configuration and error fields', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json({
        ...metadata,
        host: { fullConfig: { env: { token: 'DO-NOT-RETURN-CONFIG' } } },
        servers: [{
          name: 'source-control', status: 'failed', source: 'user',
          config: { url: 'https://example.invalid/DO-NOT-RETURN-URL' },
          error: 'DO-NOT-RETURN-ERROR',
        }],
      })))
      const result = await listSessionMcpServers('computer', 'session', 'copilot')
      expect(result.servers).toEqual([expect.objectContaining({ name: 'source-control', status: 'failed' })])
      expect(JSON.stringify(result)).not.toContain('DO-NOT-RETURN')
      expect(result).not.toHaveProperty('host')
    })

    it('does not retain skill instructions or file paths outside the summary', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json({
        ...metadata,
        skills: [{ name: 'review', description: 'A safe description', instructions: 'PRIVATE-INSTRUCTIONS', path: '/private/skill.md' }],
      })))
      const result = await listSessionSkills('computer', 'session', 'copilot')
      expect(result.skills[0].description).toBe('A safe description')
      expect(JSON.stringify(result)).not.toContain('PRIVATE-INSTRUCTIONS')
      expect(result.skills[0]).not.toHaveProperty('path')
    })

    it.each([
      { ...metadata, computerId: 'other', skills: [] },
      { ...metadata, sessionId: 'other', skills: [] },
      { ...metadata, provider: 'claude', skills: [] },
      { ...metadata, scope: 'invented', skills: [] },
      { ...metadata, capturedAt: 'not a timestamp', skills: [] },
      { ...metadata, skills: [{ name: null }] },
      { ...metadata, scope: 'unavailable', skills: [] },
      { ...metadata, scope: 'unavailable', message: 'Unavailable', skills: [{ name: 'not really unavailable' }] },
    ])('rejects a malformed or foreign skills response %#', async (payload) => {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json(payload)))
      await expect(listSessionSkills('computer', 'session', 'copilot'))
        .rejects.toThrow('invalid skills response')
    })

    it.each([
      { ...metadata, computerId: 'other', servers: [] },
      { ...metadata, servers: [{ name: 'server', status: 'not-a-status' }] },
      { ...metadata, servers: [{ name: 'server', status: 'connected', toolCount: -1 }] },
    ])('rejects a malformed or foreign MCP response %#', async (payload) => {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json(payload)))
      await expect(listSessionMcpServers('computer', 'session', 'copilot'))
        .rejects.toThrow('invalid MCP response')
    })

    it('preserves an explicit unavailable reason instead of turning it into an empty catalog', async () => {
      const payload = { ...metadata, scope: 'unavailable', message: 'The provider has not reported resources.', servers: [] }
      vi.stubGlobal('fetch', vi.fn(async () => Response.json(payload)))
      await expect(listSessionMcpServers('computer', 'session', 'copilot')).resolves.toMatchObject(payload)
    })

    it('does not reflect a malformed JSON body into an error message', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('PRIVATE-MALFORMED-BODY')))
      await expect(listSessionSkills('computer', 'session', 'copilot'))
        .rejects.toThrow('invalid resource response')
    })
  })

  it('does not mark a bodyless queue DELETE as JSON', async () => {
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      expect(init?.method).toBe('DELETE')
      expect(new Headers(init?.headers).has('content-type')).toBe(false)
      return Response.json({
        session: {},
        prompt: { id: 'queued', content: 'edit me', createdAt: '' },
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    await removeQueuedPrompt('computer', 'session', 'queued')

    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('marks requests with JSON bodies as JSON', async () => {
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      expect(new Headers(init?.headers).get('content-type')).toBe(
        'application/json',
      )
      return Response.json({ session: {} })
    })
    vi.stubGlobal('fetch', fetchMock)

    await sendMessage('computer', 'session', { content: 'hello' })

    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('lists summaries of the background tasks of one owning session', async () => {
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      expect(path).toBe('/api/computers/computer/sessions/session/tasks?summary=1')
      expect(init?.method).toBeUndefined()
      return Response.json({
        tasks: [],
        runningCount: 0,
        supported: true,
        summary: true,
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(listBackgroundTasks('computer', 'session')).resolves.toEqual({
      tasks: [],
      runningCount: 0,
      supported: true,
      summary: true,
    })
  })

  it('aborts a hung background-task listing within the snapshot deadline', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let signal: AbortSignal | undefined
    vi.stubGlobal('fetch', vi.fn((_path: string, init?: RequestInit) => {
      signal = init?.signal ?? undefined
      return new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
      })
    }))
    const listing = listBackgroundTasks('computer', 'session').catch((caught: unknown) => caught)
    await vi.advanceTimersByTimeAsync(HUB_SNAPSHOT_TIMEOUT_MS)
    expect(signal?.aborted).toBe(true)
    expect(await listing).toMatchObject({ hubUnreachable: true })
  })

  it('reads one background task whole from its owning session without caching it', async () => {
    const task = {
      id: 'task/id', type: 'agent', description: 'Review', status: 'running',
      startedAt: '2026-11-24T12:00:00.000Z', prompt: 'Review the change', canCancel: false,
    }
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      expect(path).toBe('/api/computers/computer/sessions/session/tasks/task%2Fid')
      expect(init?.cache).toBe('no-store')
      return Response.json(task)
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(readBackgroundTask('computer', 'session', 'task/id')).resolves.toEqual(task)
  })

  it('cancels a background task through its owning session', async () => {
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      expect(path).toBe(
        '/api/computers/computer/sessions/session/tasks/task%2Fid/cancel?summary=1',
      )
      expect(init?.method).toBe('POST')
      expect(init?.body).toBe('{}')
      return Response.json({
        tasks: [],
        runningCount: 0,
        supported: true,
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    await cancelBackgroundTask('computer', 'session', 'task/id')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('reads a tool call in full from its owning session without caching it', async () => {
    const detail = {
      toolCallId: 'call_bash', toolName: 'bash', kind: 'tool', status: 'completed',
      startedAt: '2026-11-20T06:00:00.000Z', completedAt: '2026-11-20T06:00:01.000Z', durationMs: 1000,
      arguments: { format: 'command', text: 'pnpm test', truncated: false, originalBytes: 9 },
      result: { text: 'ok', truncated: false, originalBytes: 2 },
    }
    const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) => Response.json(detail))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getActivityDetail('computer/one', 'session/one', 'call_bash')).resolves.toEqual(detail)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/computers/computer%2Fone/sessions/session%2Fone/activities/call_bash',
      expect.objectContaining({ cache: 'no-store' }),
    )
  })

  it('refuses tool call details it cannot show as text', async () => {
    for (const invalid of [
      { toolCallId: 'call_bash', toolName: 'bash', kind: 'tool', status: 'done' },
      { toolCallId: 'call_bash', toolName: 'bash', kind: 'tool', status: 'completed', result: { text: { html: '<b>' } } },
      { toolCallId: 'call_bash', toolName: 'bash', kind: 'tool', status: 'completed',
        arguments: { format: 'html', text: '<b>', truncated: false, originalBytes: 3 } },
    ]) {
      vi.stubGlobal('fetch', vi.fn(async () => Response.json(invalid)))
      await expect(getActivityDetail('computer', 'session', 'call_bash'))
        .rejects.toThrow('The computer returned tool call details this app cannot show.')
    }
  })

  it('keeps the status of a refused tool call read', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(
      { error: 'Tool call details are unavailable for this provider.' }, { status: 501 },
    )))
    await expect(getActivityDetail('computer', 'session', 'toolu_bash')).rejects.toMatchObject({
      statusCode: 501, message: 'Tool call details are unavailable for this provider.',
    })
  })

  it('lets the browser set the multipart boundary for audio uploads', async () => {
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      expect(init?.method).toBe('POST')
      expect(init?.body).toBeInstanceOf(FormData)
      expect(new Headers(init?.headers).has('content-type')).toBe(false)
      return Response.json({ transcript: 'An idea', durationSeconds: 3 })
    })

    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['audio'], 'idea.m4a', { type: 'audio/x-m4a' })

    await expect(transcribeAudio(file)).resolves.toEqual({
      transcript: 'An idea',
      durationSeconds: 3,
    })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it.each([undefined, { computerId: 'hub-route', lifecycleGeneration: 'paired-generation' }])(
    'uploads audio with the fetched owner, omitting it only on an older hub (%j)',
    async (owner) => {
      const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
        if (path === '/api/transcriptions/owner') {
          return owner ? Response.json({ owner }) : Response.json({ error: 'Not found' }, { status: 404 })
        }
        expect(path).toBe(owner ? '/api/transcriptions/pinned' : '/api/transcriptions')
        expect(init?.method).toBe('POST')
        const header = new Headers(init?.headers).get('x-agentic-remote-transcription-owner')
        expect(header === null ? undefined : JSON.parse(decodeURIComponent(header))).toEqual(owner)
        return Response.json({ transcript: 'An idea', durationSeconds: 3 })
      })
      vi.stubGlobal('fetch', fetchMock)
      const file = new File(['audio'], 'idea.m4a', { type: 'audio/x-m4a' })

      expect(await transcribeAudio(file, await getTranscriptionOwner())).toEqual({
        transcript: 'An idea', durationSeconds: 3,
      })
      expect(fetchMock).toHaveBeenCalledTimes(2)
    },
  )

  it('does not send a pinned upload through the legacy route after hub rollback', async () => {
    const fetchMock = vi.fn(async (path: string) => path === '/api/transcriptions'
      ? Response.json({ transcript: 'Wrong legacy owner', durationSeconds: 3 })
      : Response.json({ error: 'Route not found' }, { status: 404 }))
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['audio'], 'idea.m4a', { type: 'audio/x-m4a' })
    const owner = { computerId: 'original-route', lifecycleGeneration: 'original-generation' }

    await expect(transcribeAudio(file, owner)).rejects.toThrow(/reload/i)
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(['/api/transcriptions/pinned'])
  })

  it('does not send a pinned model action through the legacy route after rollback', async () => {
    const fetchMock = vi.fn(async () => Response.json({ error: 'Route not found' }, { status: 404 }))
    vi.stubGlobal('fetch', fetchMock)
    const owner = { computerId: 'original-route', lifecycleGeneration: 'original-generation' }

    await expect(manageTranscriptionModel('delete', 'zipformer-en', owner)).rejects.toThrow(/reload/i)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/transcription/pinned-models/zipformer-en',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('uploads session files as browser multipart data', async () => {
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      expect(path).toBe('/api/computers/computer/sessions/session/files')
      expect(init?.method).toBe('POST')
      expect(init?.body).toBeInstanceOf(FormData)
      expect(new Headers(init?.headers).has('content-type')).toBe(false)
      return Response.json({
        file: {
          name: 'statement.pdf',
          path: '/private/statement.pdf',
          size: 4,
        },
      })
    })
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['data'], 'statement.pdf', {
      type: 'application/pdf',
    })

    await expect(
      uploadSessionFile('computer', 'session', file),
    ).resolves.toEqual({
      name: 'statement.pdf',
      path: '/private/statement.pdf',
      size: 4,
    })
  })

  it.each([
    ['session attachment', (file: File) => uploadSessionFile('computer', 'session', file)],
    ['Oracle attachment', uploadManagerFile],
    ['audio transcription', transcribeAudio],
  ] as const)('rejects an oversized %s before it reaches Dev Tunnels', async (_label, upload) => {
    vi.stubGlobal('location', new URL('https://fixture-4317.usw2.devtunnels.ms'))
    const fetchMock = vi.fn(async () => Response.json({
      file: { name: 'large.dat' }, transcript: 'Synthetic transcription',
    }))
    vi.stubGlobal('fetch', fetchMock)
    for (const size of [16_000_001, 15_999_999]) {
      const file = new File([new Uint8Array(size)], 'large.dat')
      await expect(upload(file)).rejects.toThrow(/Microsoft Dev Tunnels.*16 MB/)
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('counts UTF-8 filenames in the Dev Tunnels multipart size allowance', async () => {
    vi.stubGlobal('location', new URL('https://fixture-4317.usw2.devtunnels.ms'))
    const fetchMock = vi.fn(async () => Response.json({ file: { name: 'large.pdf' } }))
    vi.stubGlobal('fetch', fetchMock)
    const file = new File([new Uint8Array(15_999_400)], `${'é'.repeat(320)}.pdf`, { type: 'application/pdf' })
    await expect(uploadSessionFile('computer', 'session', file)).rejects.toThrow(/Microsoft Dev Tunnels.*16 MB/)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['https://fixture-4317.usw2.devtunnels.ms', 15_999_500],
    ['http://localhost:4317', 25 * 1024 * 1024],
    ['https://access.example.test', 16_000_001],
    ['https://devtunnels.ms.example.test', 16_000_001],
    ['https://notdevtunnels.ms', 16_000_001],
  ])('allows an attachment via %s at %i bytes within the file limit', async (origin, size) => {
    vi.stubGlobal('location', new URL(origin))
    const uploaded = { name: 'attachment.pdf', path: '/private/attachment.pdf', size }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ file: uploaded })))

    const file = new File([new Uint8Array(size)], uploaded.name, { type: 'application/pdf' })
    await expect(uploadSessionFile('computer', 'session', file)).resolves.toEqual(uploaded)
  })

  it('requires a JSON confirmation for push test requests', async () => {
    const fetchMock = vi.fn(async (_path: string, init?: RequestInit) => {
      expect(init?.method).toBe('POST')
      expect(init?.body).toBe(JSON.stringify({ confirm: true }))
      expect(new Headers(init?.headers).get('content-type')).toBe(
        'application/json',
      )
      return Response.json({ sent: 1 })
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(sendTestPushNotification()).resolves.toEqual({ sent: 1 })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('validates a session folder on its owning computer', async () => {
    const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
      expect(path).toBe(
        '/api/computers/computer/directories/validate',
      )
      expect(init?.method).toBe('POST')
      expect(init?.body).toBe(JSON.stringify({ path: '~/src' }))
      return Response.json({ path: '/home/tester/src' })
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      validateSessionDirectory('computer', '~/src'),
    ).resolves.toBe('/home/tester/src')
  })
})

describe('The last opened session', () => {
  const open = { browser: 'home', count: 3 }
  const lastOpened = { computerId: 'hub', sessionId: 'session-b', openedAt: '2026-12-05T12:00:00.000Z', open }

  it('reads the session last opened in any browser, and none from a hub that does not keep it', async () => {
    const fetchMock = vi.fn(async () => Response.json({ lastOpened }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchLastOpenedSession()).resolves.toEqual(lastOpened)
    expect(fetchMock).toHaveBeenCalledWith('/api/last-opened-session', expect.objectContaining({ cache: 'no-store' }))

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ lastOpened: { ...lastOpened, sessionId: '' } })))
    await expect(fetchLastOpenedSession()).resolves.toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Not found' }, { status: 404 })))
    await expect(fetchLastOpenedSession()).resolves.toBeNull()
  })

  it('records a session the reader opened', async () => {
    const fetchMock = vi.fn(async () => Response.json({ lastOpened }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(saveLastOpenedSession('hub', 'session-b', open)).resolves.toEqual(lastOpened)
    expect(fetchMock).toHaveBeenCalledWith('/api/last-opened-session', expect.objectContaining({
      method: 'PUT',
      keepalive: true,
      body: JSON.stringify({ computerId: 'hub', sessionId: 'session-b', open }),
    }))
  })
})

describe('Queued dispatch confirmations', () => {
  const session = {
    id: 'session', computerId: 'computer', computerName: 'Fixture',
    title: 'Queued fixture', cwd: '/tmp/fixture', updatedAt: '2026-09-05T00:00:00Z',
    isOpen: true, status: 'idle', messages: [],
  }
  const accepted = {
    outcome: 'sent', promptId: 'queued', attemptId: 'attempt-1', session,
  }

  it('dispatches exactly one named item with unchanged prompt whitespace', async () => {
    const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) => Response.json(accepted))
    vi.stubGlobal('fetch', fetchMock)
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', '  rewritten\n'))
      .resolves.toEqual(accepted)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/computers/computer/sessions/session/queue/queued/dispatch',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ content: '  rewritten\n' }),
        signal: expect.any(AbortSignal),
      }),
    )
  })

  it.each([408, 499, 500, 502, 504])('keeps HTTP %i delivery uncertain', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Unconfirmed' }, { status })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: true })
  })

  it('treats a bare 409 refusal from this route as definite', async () => {
    // Doubt about this route is answered in the body, as an uncertain outcome.
    // A 409 is the queue refusing before anything was handed over, so the
    // rewrite it refused is still safe to send again.
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Queue refused' }, { status: 409 })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: false })
  })

  it('still believes a 409 that says delivery was uncertain', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      Response.json({ error: 'Refused after paste', uncertainDelivery: true }, { status: 409 })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: true })
  })

  it.each([400, 401, 403, 404, 422, 429])('recognizes an HTTP %i admission refusal', async (status) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Not admitted' }, { status })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: false })
  })

  it('preserves an explicit uncertain HTTP 409 queued delivery', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'The request crossed the delivery boundary',
      uncertainDelivery: true,
    }, { status: 409 })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: true })
  })

  it('recognizes an explicit definitive HTTP 409 queued refusal', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      error: 'The terminal is busy',
      uncertainDelivery: false,
    }, { status: 409 })))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ statusCode: 409, uncertainDelivery: false })
  })

  it('never retries a lost transport acknowledgment', async () => {
    const fetchMock = vi.fn(async () => { throw new TypeError('Connection lost') })
    vi.stubGlobal('fetch', fetchMock)
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: true })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('preserves a remote transport uncertainty without inventing an attempt ID', async () => {
    const result = {
      outcome: 'uncertain', promptId: 'queued', delivery: 'unknown',
      message: 'The owning computer did not confirm dispatch. No automatic retry was made.',
    }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(result)))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .resolves.toEqual(result)
  })

  it.each([
    null,
    { ...accepted, promptId: 'another-queued-item' },
    { ...accepted, attemptId: undefined },
    { ...accepted, session: undefined },
    { ...accepted, session: { ...session, computerId: 'another-computer' } },
    { ...accepted, session: { ...session, id: 'another-session' } },
    { ...accepted, session: { ...session, messages: undefined } },
    { ...accepted, outcome: 'refused', restored: undefined },
    { ...accepted, outcome: 'uncertain', delivery: undefined },
    { outcome: 'uncertain', promptId: 'queued', delivery: 'accepted' },
  ])('does not release ownership for an incomplete or mismatched response %#', async (result) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(result)))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: true })
  })

  it('keeps a response whose body was lost uncertain', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('incomplete')))
    await expect(dispatchQueuedPrompt('computer', 'session', 'queued', 'text'))
      .rejects.toMatchObject({ uncertainDelivery: true })
  })

  it('sends the exact unconfirmed attempt acknowledgment with a queue discard', async () => {
    const fetchMock = vi.fn(async () => Response.json({ session, prompt: { id: 'queued' } }))
    vi.stubGlobal('fetch', fetchMock)
    await removeQueuedPrompt('computer', 'session', 'queued', 'attempt-1')
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      '/api/computers/computer/sessions/session/queue/queued',
      expect.objectContaining({
        method: 'DELETE', body: JSON.stringify({ acknowledgesDispatch: 'attempt-1' }),
      }),
    )
  })
})

describe('API error messages', () => {
  async function failWith(
    status: number,
    body: Record<string, unknown>,
  ): Promise<string> {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(body, { status })),
    )
    return sendMessage('computer', 'session', { content: 'hello' }).then(
      () => 'no error thrown',
      (error: Error) => error.message,
    )
  }

  it('surfaces the reason from the app error shape', async () => {
    await expect(
      failWith(400, { error: 'Sessions are restricted to the user home directory' }),
    ).resolves.toBe('Sessions are restricted to the user home directory')
  })

  it("surfaces the reason from Fastify's default client-error shape", async () => {
    await expect(
      failWith(400, { statusCode: 400, error: 'Bad Request', message: 'Folder does not exist' }),
    ).resolves.toBe('Folder does not exist')
  })

  it('retains the HTTP status for definitive submission handling', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: 'Prompt is too long' }, { status: 400 })),
    )
    await expect(
      sendMessage('computer', 'session', { content: 'hello' }),
    ).rejects.toMatchObject({ message: 'Prompt is too long', statusCode: 400 })
  })

  it('never surfaces an internal 5xx message', async () => {
    await expect(
      failWith(500, {
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'database on fire',
      }),
    ).resolves.toBe('Internal Server Error')
  })

  it('falls back to the status when there is no body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 503 })),
    )
    await expect(
      sendMessage('computer', 'session', { content: 'hello' }).then(
        () => 'no error thrown',
        (error: Error) => error.message,
      ),
    ).resolves.toBe('Request failed (503)')
  })
})

describe('settings profile requests', () => {
  const settings = { profileId: 'p', revision: 2, values: { accent: 'teal' } }

  it('reads, changes, and imports the hub profile without browser caching', async () => {
    const fetchMock = vi.fn(async (path: string, _init?: RequestInit) =>
      Response.json(path === '/api/settings' ? { settings, conflicts: ['accent'] } : { settings }),
    )
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchSettingsProfile()).resolves.toEqual(settings)
    await expect(
      saveSettingsChanges({ accent: { value: 'rose', baseRevision: 1 } }, 'device-1'),
    ).resolves.toEqual({ settings, conflicts: ['accent'] })
    await expect(importSettingsProfile({ sessionSort: 'name' }, 'device-1')).resolves.toEqual(settings)
    expect(fetchMock.mock.calls.map(([path, init]) => [path, init?.method, init?.cache, init?.body]))
      .toEqual([
        ['/api/settings', undefined, 'no-store', undefined],
        [
          '/api/settings', 'PATCH', 'no-store',
          JSON.stringify({ deviceId: 'device-1', changes: { accent: { value: 'rose', baseRevision: 1 } } }),
        ],
        [
          '/api/settings/import', 'POST', 'no-store',
          JSON.stringify({ deviceId: 'device-1', values: { sessionSort: 'name' } }),
        ],
      ])
  })

  it('reports a refused change with its status so it is not retried', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      Response.json({ error: 'Setting accent is not a known accent' }, { status: 400 })))
    await expect(saveSettingsChanges({ accent: { value: 'x', baseRevision: 0 } }))
      .rejects.toMatchObject({ statusCode: 400, message: 'Setting accent is not a known accent' })
  })
})

describe('Hub sign-in', () => {
  // Cloudflare Access's answer to an app request after its session lapsed.
  const gatewayChallenge = () => new Response(null, {
    status: 401,
    headers: {
      'www-authenticate': 'Cloudflare-Access resource_metadata="https://hub.example/.well-known/cloudflare-access-protected-resource/api/computers"',
    },
  })
  // What `fetch` resolves with when a `redirect: 'manual'` request is redirected.
  const redirected = () =>
    ({ type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() }) as Response

  afterEach(() => setHubSignInExpired(false))

  it.each([
    ['a JSON request', () => listComputers()],
    ['a bodyless request', () => removeComputer('computer')],
    ['a Knowledge-root request', () => getSessionKnowledgeRoot('computer', 'session')],
    ['a queued-prompt dispatch', () => dispatchQueuedPrompt('computer', 'session', 'queued', 'edit me')],
  ])('reports a gateway challenge to %s as an expired sign-in that delivered nothing', async (_name, call) => {
    const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) => gatewayChallenge())
    vi.stubGlobal('fetch', fetchMock)

    const caught = await call().then(() => undefined, (error: unknown) => error)

    const init = fetchMock.mock.calls[0]?.[1]
    // Access answers an app request with a readable 401 instead of a
    // cross-origin login redirect that `fetch` can only report as a failure.
    expect(new Headers(init?.headers).get('x-requested-with')).toBe('XMLHttpRequest')
    expect(init?.redirect).toBe('manual')
    expect(caught).toBeInstanceOf(HubSignInExpiredError)
    expect(caught).toHaveProperty('uncertainDelivery', false)
    expect(hubSignInExpired()).toBe(true)
  })

  it('reports a redirected request as an expired sign-in', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => redirected()))

    await expect(sendMessage('computer', 'session', { content: 'hello' }))
      .rejects.toBeInstanceOf(HubSignInExpiredError)
    expect(hubSignInExpired()).toBe(true)
  })

  it('leaves the hub\'s own 401 an ordinary error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(
      { error: 'Oracle voice ticket is invalid or expired' },
      { status: 401 },
    )))

    await expect(listComputers()).rejects.toThrow('Oracle voice ticket is invalid or expired')
    expect(hubSignInExpired()).toBe(false)
  })

  it('clears an expired sign-in once the gateway lets a request through, even one the hub fails', async () => {
    setHubSignInExpired(true)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('upstream unavailable', { status: 502 })))

    await expect(listComputers()).rejects.toMatchObject({ statusCode: 502 })
    expect(hubSignInExpired()).toBe(false)
  })

  it('ignores a late answer to a request sent before the latest refused one', async () => {
    let answerEarlier: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { answerEarlier = resolve }))
      .mockImplementationOnce(async () => gatewayChallenge())
      .mockImplementationOnce(async () => Response.json({ computers: [] })))

    const earlier = listComputers()
    await expect(listComputers()).rejects.toBeInstanceOf(HubSignInExpiredError)
    answerEarlier(Response.json({ computers: [] }))
    await earlier
    // Sent before the refusal, its answer says nothing about the sign-in since.
    expect(hubSignInExpired()).toBe(true)

    await listComputers()
    expect(hubSignInExpired()).toBe(false)
  })

  it('lets a request sent after a refused one clear it, whichever is answered first', async () => {
    let refuseEarlier: (response: Response) => void = () => undefined
    let answerLater: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { refuseEarlier = resolve }))
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { answerLater = resolve })))

    const earlier = listComputers().catch((error: unknown) => error)
    const later = listComputers()
    refuseEarlier(gatewayChallenge())
    expect(await earlier).toBeInstanceOf(HubSignInExpiredError)
    answerLater(Response.json({ computers: [] }))
    await later
    // Sent after the refused one, its answer is the newer word on the sign-in.
    expect(hubSignInExpired()).toBe(false)
  })

  it('probes why the event socket failed, through the sign-in check', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => gatewayChallenge()))
    // An expired sign-in goes to its own notice.
    await expect(probeHubConnection()).resolves.toBeUndefined()
    expect(hubSignInExpired()).toBe(true)

    const answers = async (response: Response) => {
      vi.stubGlobal('fetch', vi.fn(async () => response))
      return probeHubConnection()
    }
    expect(await answers(new Response('<html>Bad gateway</html>', { status: 503 }))).toEqual({ kind: 'hub-not-answering' })
    expect(await answers(new Response('<html>1033</html>', { status: 530 }))).toEqual({ kind: 'cloudflare' })
    expect(await answers(new Response('<html></html>', { status: 525 }))).toBeUndefined()
    // The hub marks its own errors, such as a paired computer offline; a gateway's JSON 5xx is no answer.
    expect(await answers(new Response('{"error":"Computer is offline"}', {
      status: 503, headers: { 'x-agentic-remote-hub-error': '1' },
    }))).toBe('answered')
    expect(await answers(Response.json({ error: 'Bad gateway' }, { status: 502 }))).toEqual({ kind: 'hub-not-answering' })
    expect(await answers(Response.json({ error: 'Not found' }, { status: 404 }))).toBe('answered')
    expect(await answers(Response.json({ version: '1' }))).toBe('answered')

    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    vi.stubGlobal('navigator', { onLine: true })
    await expect(probeHubConnection()).resolves.toEqual({ kind: 'unreachable' })
    vi.stubGlobal('navigator', { onLine: false })
    await expect(probeHubConnection()).resolves.toEqual({ kind: 'offline' })
  })

  it("records the words of a read the hub never answered, and never a send's or the hub's own", async () => {
    vi.stubGlobal('navigator', { onLine: true })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('A send went nowhere') }))
    await expect(request('/api/things', { method: 'POST', body: '{}' })).rejects.toThrow('A send went nowhere')
    expect(isNoAnswerMessage('A send went nowhere')).toBe(false)

    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Bad gateway</html>', { status: 502 })))
    const gateway = await listComputers().then(() => new Error('answered'), (error: Error) => error)
    expect(isNoAnswerMessage(gateway.message)).toBe(true)
    expect(isNoAnswerMessage("The hub isn't answering. It may be restarting.")).toBe(true)

    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Computer "Laptop" is offline' }, {
      status: 503, headers: { 'x-agentic-remote-hub-error': '1' },
    })))
    const own = await listComputers().then(() => new Error('answered'), (error: Error) => error)
    expect(own.message).toBe('Computer "Laptop" is offline')
    expect(isNoAnswerMessage(own.message)).toBe(false)
  })
})

describe('session categories', () => {
  it('reads the categories and sends each change to its route with its revision', async () => {
    const snapshot = { revision: 3, categories: [] }
    const fetchMock = vi.fn(async () => Response.json({ sessionCategories: snapshot }))
    vi.stubGlobal('fetch', fetchMock)
    const sent = () => {
      const [path, init] = fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit]
      return { path, method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : undefined }
    }

    await expect(fetchSessionCategories()).resolves.toEqual(snapshot)
    expect(sent()).toEqual({ path: '/api/session-categories', method: 'GET', body: undefined })

    await expect(saveSessionCategoryChange(3, {
      type: 'create', id: 'lab', name: 'Homelab', sessions: ['hub:a', 'node-1:b:c'],
    })).resolves.toEqual(snapshot)
    expect(sent()).toEqual({
      path: '/api/session-categories',
      method: 'POST',
      body: {
        revision: 3, id: 'lab', name: 'Homelab',
        sessions: [{ computerId: 'hub', sessionId: 'a' }, { computerId: 'node-1', sessionId: 'b:c' }],
      },
    })

    await saveSessionCategoryChange(4, { type: 'update', categoryId: 'a/b', collapsed: true })
    expect(sent()).toEqual({
      path: '/api/session-categories/a%2Fb', method: 'PATCH', body: { revision: 4, collapsed: true },
    })

    await saveSessionCategoryChange(5, { type: 'delete', categoryId: 'lab' })
    expect(sent()).toEqual({ path: '/api/session-categories/lab?revision=5', method: 'DELETE', body: undefined })

    await saveSessionCategoryChange(6, { type: 'move', sessions: ['hub:a'], categoryId: null })
    expect(sent()).toEqual({
      path: '/api/session-categories/move',
      method: 'POST',
      body: { revision: 6, categoryId: null, sessions: [{ computerId: 'hub', sessionId: 'a' }] },
    })
    await saveSessionCategoryChange(7, { type: 'move', sessions: ['hub:a'], categoryId: 'lab', index: 2 })
    expect(sent().body).toEqual({
      revision: 7, categoryId: 'lab', index: 2, sessions: [{ computerId: 'hub', sessionId: 'a' }],
    })
  })
})
