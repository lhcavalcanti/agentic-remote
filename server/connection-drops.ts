import { isIP } from 'node:net'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH } from '../shared/connection-drops.js'

// Unknown fields are dropped, so a newer page's drop still lands.
const dropSchema = z.object({
  cause: z.enum(CONNECTION_DROP_CAUSES),
  seconds: z.number().int().min(0).max(CONNECTION_DROP_MAX_SECONDS),
  samePage: z.boolean(),
})

/**
 * Logs why a page lost the hub as one `connection.drop` line: the fields
 * above and whether the page was opened at an IP address, never the host or
 * anything else it sent.
 */
export function registerConnectionDropRoute(app: FastifyInstance): void {
  app.post(CONNECTION_DROP_PATH, { bodyLimit: 1024 }, async (request, reply) => {
    const drop = dropSchema.safeParse(request.body)
    if (!drop.success) return reply.code(400).send({ error: 'Invalid connection drop' })
    const host = request.headers.host?.replace(/:\d+$/, '') ?? ''
    const address = host.startsWith('[') || isIP(host) ? 'ip' : 'name'
    app.log.info({ event: 'connection.drop', ...drop.data, address })
    return reply.code(204).send()
  })
}
