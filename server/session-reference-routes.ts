import type { FastifyInstance, FastifyRequest } from 'fastify'
import { SessionReferenceError, type ReferenceTarget, type SessionReferenceGrants } from './session-reference-grants.js'

const QUESTION_LIMIT = 4_000
/** From this many uses left, an answer says so. */
const FEW_LEFT = 3
const FROM_ELSEWHERE = ['origin', 'sec-fetch-site', 'forwarded', 'x-forwarded-for', 'x-forwarded-host', 'cf-connecting-ip']

export interface ReferenceAnswer {
  answer: string
  contextTrimmed?: boolean
  /** What the session is doing, when it is in the middle of a turn. */
  busy?: string
}

export interface SessionReferenceActions {
  /** Its failures are shown as they are when they are `SessionReferenceError`s, and logged otherwise. */
  ask(target: ReferenceTarget, question: string): Promise<ReferenceAnswer>
}

/** Only a program on this computer calls these: no page, and nothing through a proxy or from the network. */
function fromThisComputer({ headers, socket }: FastifyRequest): boolean {
  return FROM_ELSEWHERE.every((name) => headers[name] === undefined) &&
    socket.remoteAddress !== undefined && socket.remoteAddress === socket.localAddress
}

/** What the `agentic-remote ask` command calls, for the session it runs in. */
export function registerSessionReferenceRoutes(
  app: FastifyInstance,
  grants: SessionReferenceGrants,
  actions: SessionReferenceActions,
): void {
  const asking = new Set<string>()

  app.post<{ Body: { file?: unknown; text?: unknown } | null }>('/agent/references/ask', async (request, reply) => {
    if (!fromThisComputer(request)) return reply.code(403).send({ error: 'This can only be used from this computer.' })
    const { file, text } = request.body ?? {}
    if (typeof file !== 'string' || !file) return reply.code(400).send({ error: 'Name the file of the mention.' })
    const question = typeof text === 'string' ? text.trim() : ''
    if (!question || question.length > QUESTION_LIMIT) {
      return reply.code(400).send({ error: 'Say what to ask, in at most 4,000 characters.' })
    }
    let title = 'The session'
    let ownerId: string | undefined
    try {
      ownerId = await grants.owner(file)
      if (asking.has(ownerId)) {
        ownerId = undefined
        throw new SessionReferenceError('Your last question is still being answered. Wait for it, then ask again.', 409)
      }
      asking.add(ownerId)
      const { target, left } = await grants.spend(file, 'ask')
      title = target.title
      const { answer, contextTrimmed, busy } = await actions.ask(target, question)
      const notes = [
        ...(contextTrimmed ? [`${title} is too long to read whole, so this comes from its latest messages.`] : []),
        ...(busy ? [`${title} is in the middle of its work, which this answer cannot see. ${busy}`] : []),
        ...(left < FEW_LEFT ? [`${left === 1 ? '1 question' : `${left || 'no'} questions`} left for this mention.`] : []),
      ]
      return { text: [answer, ...(notes.length ? [''] : []), ...notes.map((note) => `Note: ${note}`)].join('\n') }
    } catch (error) {
      if (error instanceof SessionReferenceError) return reply.code(error.statusCode).send({ error: error.message })
      request.log.error({ err: error }, 'A mentioned session could not answer')
      return reply.code(502).send({ error: `${title} could not answer. Try again later, or read its summary.` })
    } finally {
      if (ownerId) asking.delete(ownerId)
    }
  })
}
