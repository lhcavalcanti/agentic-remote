import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopilotClient, defineTool } from '@github/copilot-sdk'
import type { ProviderConfig } from '@github/copilot-sdk'
import { AgentService } from './agent-service.js'
import type { CopilotClientLike } from './agent-service.js'
import { SessionStore } from './session-store.js'

/**
 * Side questions against the bundled Copilot runtime, with a loopback
 * Responses provider in place of a model. Every turn and answer is synthetic,
 * and the provider records sizes only.
 */

/** The longest request field the provider in #1001 accepted. */
const PROVIDER_FIELD_LIMIT = 1_048_576
const MODEL = 'synthetic-model'
/**
 * A window as large as the model's in #1001. The runtime assumes 128,000
 * tokens for a model it does not know, and would compact and cut the history
 * down to that itself.
 */
const MODEL_WINDOW = 1_000_000

interface AskRequest {
  instructions: number
  input: number
  tools: number
}

/** A Responses endpoint that answers a side question with `ANSWER`. */
async function loopbackProvider(toolOutput: () => number) {
  let responses = 0
  const asks: AskRequest[] = []
  /** Input size of each turn the source session asked. */
  const turns: number[] = []
  let failAsks = false
  const server = http.createServer((request, response) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
        instructions?: string
        input?: Array<{ type?: string }>
        tools?: Array<{ name?: string }>
        stream?: boolean
      }
      const input = body.input ?? []
      const tools = body.tools ?? []
      const id = `resp_${++responses}`
      if (body.stream) {
        // Only a side question streams here; turns are asked non-streaming.
        const ask = {
          instructions: body.instructions?.length ?? 0,
          input: JSON.stringify(input).length,
          tools: tools.length,
        }
        asks.push(ask)
        // The refusal in #1001: what the model is sent must fit one field.
        if (failAsks || ask.instructions + ask.input > PROVIDER_FIELD_LIMIT) {
          response.writeHead(400, { 'content-type': 'application/json' })
          response.end(JSON.stringify({
            error: { type: 'invalid_request_error', message: 'Synthetic refusal: request too large.' },
          }))
          return
        }
        const item = {
          type: 'message', id: `msg_${id}`, role: 'assistant', status: 'completed',
          content: [{ type: 'output_text', text: 'ANSWER', annotations: [] }],
        }
        const done = {
          id, object: 'response', created_at: 0, status: 'completed', model: MODEL, output: [item],
          usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
        }
        response.writeHead(200, { 'content-type': 'text/event-stream' })
        const send = (type: string, data: object) =>
          response.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`)
        send('response.created', { response: { ...done, status: 'in_progress', output: [] } })
        send('response.output_item.added', { output_index: 0, item: { ...item, content: [] } })
        send('response.output_text.delta', { item_id: item.id, output_index: 0, content_index: 0, delta: 'ANSWER' })
        send('response.output_item.done', { output_index: 0, item })
        send('response.completed', { response: done })
        response.end()
        return
      }
      turns.push(JSON.stringify(input).length)
      const callTool = toolOutput() > 0 && input.at(-1)?.type !== 'function_call_output' &&
        tools.some((tool) => tool.name === 'synthetic_read')
      const output = callTool
        ? [{ type: 'function_call', id: `fc_${id}`, call_id: `call_${id}`, name: 'synthetic_read', arguments: '{}', status: 'completed' }]
        : [{
            type: 'message', id: `msg_${id}`, role: 'assistant', status: 'completed',
            content: [{ type: 'output_text', text: `synthetic reply ${responses}`, annotations: [] }],
          }]
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({
        id, object: 'response', created_at: 0, status: 'completed', model: MODEL, output,
        usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
      }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    provider: {
      type: 'openai', wireApi: 'responses', baseUrl: `http://127.0.0.1:${port}/v1`, apiKey: 'synthetic',
      maxPromptTokens: MODEL_WINDOW,
    } satisfies ProviderConfig,
    asks,
    turns,
    failAsks(fail: boolean) {
      failAsks = fail
    },
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  }
}

/** A real client whose sessions all use the loopback provider. */
function loopbackClient(home: string, provider: ProviderConfig): CopilotClientLike {
  const real = new CopilotClient({ baseDirectory: home, useLoggedInUser: false, logLevel: 'error', workingDirectory: home })
  const byok = {
    model: MODEL,
    provider,
    modelCapabilities: {
      supports: { vision: true },
      limits: {
        max_prompt_tokens: MODEL_WINDOW,
        max_context_window_tokens: MODEL_WINDOW,
        vision: { supported_media_types: ['image/png'], max_prompt_images: 5, max_prompt_image_size: 20_000_000 },
      },
    },
  }
  return {
    start: () => real.start(),
    stop: () => real.stop(),
    listSessions: () => real.listSessions(),
    deleteSession: (sessionId) => real.deleteSession(sessionId),
    createSession: (config) => real.createSession({ ...config, ...byok }),
    resumeSession: (sessionId, config) => real.resumeSession(sessionId, { ...config, ...byok }),
    get rpc() {
      return real.rpc
    },
  } as CopilotClientLike
}

let cleanup: Array<() => Promise<unknown>> = []

beforeEach(() => {
  cleanup = []
})

afterEach(async () => {
  for (const step of cleanup.reverse()) await step().catch(() => undefined)
  vi.unstubAllEnvs()
})

async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'side-question-sdk-'))
  cleanup.push(() => rm(root, { recursive: true, force: true }))
  const home = path.join(root, 'copilot')
  const cwd = path.join(root, 'work')
  await mkdir(cwd, { recursive: true })
  await mkdir(home, { recursive: true })
  vi.stubEnv('COPILOT_HOME', home)
  // A session the hub started inherits the installed CLI's path, which the SDK would use instead.
  vi.stubEnv('COPILOT_CLI_PATH', undefined)
  let output = 0
  const loopback = await loopbackProvider(() => output)
  cleanup.push(() => loopback.close())

  /** A source session of `turns` completed turns, then let go of. */
  async function source(turns: number, options: { toolOutput?: number; prompt?: number } = {}) {
    output = options.toolOutput ?? 0
    const builder = loopbackClient(home, loopback.provider)
    cleanup.push(() => builder.stop())
    await builder.start()
    const tool = defineTool('synthetic_read', {
      description: 'Reads synthetic data',
      parameters: { type: 'object', properties: {} },
      skipPermission: true,
      handler: async () => 'o'.repeat(output),
    })
    const session = await builder.createSession({
      workingDirectory: cwd, tools: [tool], onPermissionRequest: () => ({ kind: 'approve-once' }),
    })
    for (let turn = 0; turn < turns; turn += 1) {
      await new Promise<void>((resolve, reject) => {
        const off = session.on((event) => {
          if (event.type === 'session.idle') {
            off()
            resolve()
          } else if (event.type === 'session.error') {
            off()
            reject(new Error('Synthetic turn failed'))
          }
        })
        void session.send!({
          prompt: `synthetic prompt ${turn} ${'p'.repeat(options.prompt ?? 10)}`,
          mode: 'immediate',
        })
          .catch(reject)
      })
    }
    const id = session.sessionId
    await session.disconnect().catch(() => undefined)
    await builder.stop()
    return id
  }

  async function service(sourceId: string) {
    const store = new SessionStore(path.join(root, 'state'))
    await store.initialize()
    await store.create(
      {
        id: sourceId, cwd, title: 'Synthetic source', updatedAt: new Date().toISOString(), status: 'idle',
        isOpen: true, messages: [], runtime: { allowAllPermissions: false, model: MODEL },
      },
      { managedOpen: true },
    )
    // The service's own runtime is never asked: side questions use their own.
    const main = {
      start: async () => undefined,
      stop: async () => [],
      createSession: async () => { throw new Error('Not in this fixture') },
      resumeSession: async () => { throw new Error('Not in this fixture') },
      listSessions: async () => [],
      deleteSession: async () => undefined,
      rpc: { commands: { list: async () => ({ commands: [] }) }, models: { list: async () => ({ models: [] }) } },
    }
    const agent = new AgentService(
      store,
      main as unknown as CopilotClientLike,
      async () => [],
      async () => undefined,
      undefined,
      undefined,
      { has: async () => false } as never,
      undefined,
      undefined,
      () => loopbackClient(home, loopback.provider),
    )
    await agent.start()
    cleanup.push(() => agent.stop())
    return agent
  }

  // The runtime also keeps its own hidden folder there (`.session-operation-locks`).
  const sessions = async () => (await readdir(path.join(home, 'session-state')))
    .filter((name) => !name.startsWith('.')).sort()
  const log = (id: string) => readFile(path.join(home, 'session-state', id, 'events.jsonl'), 'utf8')
  /** What was written to a session's log after `before` other than fork notices, by event type. */
  const appended = async (id: string, before: string) => {
    const after = await log(id)
    expect(after.startsWith(before)).toBe(true)
    return after.slice(before.length).split('\n').filter(Boolean).map((line) => {
      const event = JSON.parse(line) as { type: string; data?: { infoType?: string } }
      return event.data?.infoType ? `${event.type}:${event.data.infoType}` : event.type
    }).filter((type) => type !== FORK_NOTICE)
  }
  return { loopback, source, service, sessions, log, appended }
}

// The bundled runtime cuts a long tool result down when it is logged, so a
// history grows past the provider's limit through its prompts: four of these
// come to about 1.2 million characters.
const LONG_PROMPT = 300_000
// Some runtimes note a fork in the source session's log. It is the only thing a
// side question may add there.
const FORK_NOTICE = 'session.info:fork'

describe('side questions against the bundled runtime', () => {
  it('answers a short conversation with one tool-free query', async () => {
    const { loopback, source, service, sessions, log, appended } = await fixture()
    const id = await source(2)
    const before = await log(id)
    const agent = await service(id)

    await expect(agent.askSession(id, 'Synthetic question?')).resolves.toEqual({ answer: 'ANSWER' })

    expect(loopback.asks).toHaveLength(1)
    expect(loopback.asks[0].tools).toBe(0)
    expect(await sessions()).toEqual([id])
    expect(await appended(id, before)).toEqual([])
  }, 120_000)

  it('answers a history the provider refuses from a written record that fits', async () => {
    const { loopback, source, service, sessions, log, appended } = await fixture()
    const id = await source(4, { prompt: LONG_PROMPT })
    const before = await log(id)
    const agent = await service(id)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(agent.askSession(id, 'Synthetic question?'))
      .resolves.toEqual({ answer: 'ANSWER', contextTrimmed: true })

    const [first, second] = loopback.asks
    expect(loopback.asks).toHaveLength(2)
    // The first query is the one #1001 saw refused.
    expect(first.instructions + first.input).toBeGreaterThan(PROVIDER_FIELD_LIMIT)
    expect(second.instructions + second.input).toBeLessThan(PROVIDER_FIELD_LIMIT)
    expect(second.tools).toBe(0)
    expect(await sessions()).toEqual([id])
    expect(await appended(id, before)).toEqual([])
    expect(warn).toHaveBeenCalledOnce()
  }, 240_000)

  it('deletes both temporary sessions when the record is refused too', async () => {
    const { loopback, source, service, sessions, log, appended } = await fixture()
    const id = await source(4, { prompt: LONG_PROMPT })
    const before = await log(id)
    const agent = await service(id)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    loopback.failAsks(true)

    await expect(agent.askSession(id, 'Synthetic question?')).rejects.toThrow()

    expect(loopback.asks).toHaveLength(2)
    expect(await sessions()).toEqual([id])
    expect(await appended(id, before)).toEqual([])
  }, 240_000)
})
