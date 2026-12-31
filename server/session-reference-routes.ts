import type { FastifyInstance, FastifyRequest } from 'fastify'
import { SessionReferenceError } from './session-reference-grants.js'

const QUESTION_LIMIT = 4_000
const FROM_ELSEWHERE = ['origin', 'sec-fetch-site', 'forwarded', 'x-forwarded-for', 'x-forwarded-host', 'cf-connecting-ip']
const LOOPBACK = /^(?:::1|(?:::ffff:)?127\.[\d.]+)$/

export interface SessionReferenceActions {
  /** Asks the session that file is about. A `SessionReferenceError` says why it could not, for the agent and its user. */
  ask(file: string, question: string): Promise<string>
}

/** Only a program on this computer calls these: no page, and nothing through a proxy or from the network. */
function fromThisComputer({ headers, socket: { remoteAddress: from = '', localAddress: to = '' } }: FastifyRequest): boolean {
  return FROM_ELSEWHERE.every((name) => headers[name] === undefined) &&
    // The computer's own name can be 127.0.1.1, which is reached from 127.0.0.1.
    (from ? from === to || (LOOPBACK.test(from) && LOOPBACK.test(to)) : false)
}

/** What the `agentic-remote ask` command calls, for the session it runs in. */
export function registerSessionReferenceRoutes(app: FastifyInstance, actions: SessionReferenceActions): void {
  app.post<{ Body: { file?: unknown; text?: unknown } | null }>('/agent/references/ask', async (request, reply) => {
    if (!fromThisComputer(request)) return reply.code(403).send({ error: 'This can only be used from this computer.' })
    const { file, text } = request.body ?? {}
    if (typeof file !== 'string' || !file) return reply.code(400).send({ error: 'Name the file of the mention.' })
    const question = typeof text === 'string' ? text.trim() : ''
    if (!question || question.length > QUESTION_LIMIT) {
      return reply.code(400).send({ error: 'Say what to ask, in at most 4,000 characters.' })
    }
    try {
      return { text: await actions.ask(file, question) }
    } catch (error) {
      if (!(error instanceof SessionReferenceError)) throw error
      return reply.code(error.statusCode).send({ error: error.message })
    }
  })
}
