import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopilotClient, defineTool } from '@github/copilot-sdk'
import type { ProviderConfig } from '@github/copilot-sdk'
import { AgentService } from './agent-service.js'
import type { CopilotClientLike } from './agent-service.js'
import { SessionStore } from './session-store.js'
import { SIDE_QUESTION_CONTEXT_BUDGET } from './side-question.js'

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

/** A square PNG of random pixels, which no encoder can make much smaller. */
function noisePng(side: number) {
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
    const check = Buffer.alloc(4)
    check.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, check])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(side, 0)
  header.writeUInt32BE(side, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const rows = Buffer.concat(Array.from({ length: side }, () => Buffer.concat([Buffer.alloc(1), randomBytes(side * 3)])))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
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
  let output = 0
  const loopback = await loopbackProvider(() => output)
  cleanup.push(() => loopback.close())

  /** A source session of `turns` completed turns, then let go of. */
  /** `image` is base64 PNG data the runtime sends the model natively. */
  async function source(turns: number, options: { toolOutput?: number; prompt?: number; image?: string } = {}) {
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
          ...options.image ? {
            attachments: [{ type: 'blob' as const, data: options.image, mimeType: 'image/png', displayName: 'synthetic.png' }],
          } : {},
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

  const sessions = async () => (await readdir(path.join(home, 'session-state'))).sort()
  const log = (id: string) => readFile(path.join(home, 'session-state', id, 'events.jsonl'), 'utf8')
  /** What was written to a session's log after `before`, by event type. */
  const appended = async (id: string, before: string) => {
    const after = await log(id)
    expect(after.startsWith(before)).toBe(true)
    return after.slice(before.length).split('\n').filter(Boolean).map((line) => {
      const event = JSON.parse(line) as { type: string; data?: { infoType?: string } }
      return event.data?.infoType ? `${event.type}:${event.data.infoType}` : event.type
    })
  }
  return { loopback, source, service, sessions, log, appended }
}

// The bundled runtime cuts a long tool result down when it is logged, so a
// history grows past the budget through its prompts: these four come to about
// 1.2 million characters, any one of which still fits.
const LONG_PROMPT = 300_000
// Forking through the runtime notes the fork in the source session's log. It
// is the only thing a side question may add there.
const FORK_NOTICE = ['session.info:fork']

describe('side questions on the bundled Copilot runtime', () => {
  it('answers a short session from a fork, tool-free, and deletes the fork', async () => {
    const { loopback, source, service, sessions, log, appended } = await fixture()
    const id = await source(2, { toolOutput: 1_000 })
    const before = await log(id)
    const agent = await service(id)

    await expect(agent.askSession(id, 'Synthetic question?')).resolves.toEqual({ answer: 'ANSWER' })

    expect(loopback.asks).toHaveLength(1)
    expect(loopback.asks[0].tools).toBe(0)
    expect(await sessions()).toEqual([id])
    expect(await appended(id, before)).toEqual(FORK_NOTICE)
  }, 120_000)

  it('asks over the latest turns, within the provider limit, when the history is too long', async () => {
    const { loopback, source, service, sessions, log } = await fixture()
    const id = await source(4, { prompt: LONG_PROMPT })
    const before = await log(id)
    const agent = await service(id)

    const asked = await agent.askSession(id, 'Synthetic question?')

    expect(asked).toEqual({ answer: 'ANSWER', contextTrimmed: true })
    expect(loopback.asks).toHaveLength(1)
    const [ask] = loopback.asks
    expect(ask.tools).toBe(0)
    // The excerpt keeps what fits of the latest turns, under the budget the
    // runtime's own instructions are added to.
    expect(ask.instructions + ask.input).toBeGreaterThan(2 * LONG_PROMPT)
    expect(ask.instructions + ask.input).toBeLessThan(PROVIDER_FIELD_LIMIT)
    expect(await sessions()).toEqual([id])
    expect(await log(id)).toBe(before)
  }, 120_000)

  it('asks over a text record, within the provider limit, when a turn attached a large image', async () => {
    const { loopback, source, service, sessions, log } = await fixture()
    const id = await source(2, { image: noisePng(512).toString('base64') })
    // The image went to the model natively, larger than the provider allows.
    expect(Math.max(...loopback.turns)).toBeGreaterThan(PROVIDER_FIELD_LIMIT)
    const before = await log(id)
    const agent = await service(id)

    await expect(agent.askSession(id, 'Synthetic question?')).resolves.toEqual({ answer: 'ANSWER', contextTrimmed: true })

    expect(loopback.asks).toHaveLength(1)
    const [ask] = loopback.asks
    expect(ask.tools).toBe(0)
    expect(ask.instructions + ask.input).toBeLessThan(PROVIDER_FIELD_LIMIT)
    expect(await sessions()).toEqual([id])
    expect(await log(id)).toBe(before)
  }, 120_000)

  it.each([
    ['a fork', 2, 10, FORK_NOTICE],
    ['a temporary session', 4, LONG_PROMPT, []],
  ])('deletes %s when the provider refuses the question', async (_kind, turns, prompt, notice) => {
    const { loopback, source, service, sessions, log, appended } = await fixture()
    const id = await source(turns, { prompt })
    const before = await log(id)
    const agent = await service(id)
    loopback.failAsks(true)

    await expect(agent.askSession(id, 'Synthetic question?')).rejects.toThrow()

    expect(loopback.asks.length).toBeGreaterThan(0)
    expect(await sessions()).toEqual([id])
    expect(await appended(id, before)).toEqual(notice)
  }, 120_000)

  it('refuses with 422, sending nothing, when the latest turn alone is too long', async () => {
    const { loopback, source, service, sessions, log } = await fixture()
    const id = await source(1, { prompt: SIDE_QUESTION_CONTEXT_BUDGET })
    const before = await log(id)
    const agent = await service(id)

    await expect(agent.askSession(id, 'Synthetic question?')).rejects.toMatchObject({ statusCode: 422 })

    expect(loopback.asks).toEqual([])
    expect(await sessions()).toEqual([id])
    expect(await log(id)).toBe(before)
  }, 120_000)
})
