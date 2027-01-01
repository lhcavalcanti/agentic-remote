import type { FastifyInstance, FastifyRequest } from 'fastify'
import { SessionReferenceError } from './session-reference-grants.js'

// Node's own fetch, which the command uses, sends sec-fetch-mode, but no site.
const FROM_ELSEWHERE = /^(?:origin$|sec-fetch-site$|forwarded$|x-forwarded-|x-real-ip$|via$|cf-)/
const LOOPBACK = /^(?:::1|(?:::ffff:)?127\.[\d.]+)$/

export interface SessionReferenceActions {
  /** Asks the session that file is about. A `SessionReferenceError` says why it could not, for the agent and its user. */
  ask(file: string, question: string): Promise<string>
  /** Leaves a message for that session, likewise. */
  tell(file: string, message: string): Promise<string>
}

const USES = {
  ask: { limit: 4_000, incomplete: 'Say what to ask, in at most 4,000 characters.' },
  // A terminal takes 20,000 bytes, and a character can be three.
  tell: { limit: 6_000, incomplete: 'Say what to tell it, in at most 6,000 characters.' },
} satisfies Record<keyof SessionReferenceActions, object>

/** Only a program on this computer calls these: no page, and nothing through a proxy or from the network. */
function fromThisComputer({ headers, socket: { remoteAddress: from = '', localAddress: to = '' } }: FastifyRequest): boolean {
  return !Object.keys(headers).some((name) => FROM_ELSEWHERE.test(name)) &&
    // The computer's own name can be 127.0.1.1, which is reached from 127.0.0.1.
    (from ? from === to || (LOOPBACK.test(from) && LOOPBACK.test(to)) : false)
}

/** What the `agentic-remote ask` and `tell` commands call, for the session they run in. */
export function registerSessionReferenceRoutes(app: FastifyInstance, actions: SessionReferenceActions): void {
  for (const use of ['ask', 'tell'] as const) {
    const { limit, incomplete } = USES[use]
    app.post<{ Body: { file?: unknown; text?: unknown } | null }>(`/agent/references/${use}`, async (request, reply) => {
      if (!fromThisComputer(request)) return reply.code(403).send({ error: 'This can only be used from this computer.' })
      const { file, text } = request.body ?? {}
      if (typeof file !== 'string' || !file) return reply.code(400).send({ error: 'Name the file of the mention.' })
      const words = typeof text === 'string' ? text.trim() : ''
      if (!words || words.length > limit) return reply.code(400).send({ error: incomplete })
      try {
        return { text: await actions[use](file, words) }
      } catch (error) {
        if (!(error instanceof SessionReferenceError)) throw error
        return reply.code(error.statusCode).send({ error: error.message })
      }
    })
  }
}
