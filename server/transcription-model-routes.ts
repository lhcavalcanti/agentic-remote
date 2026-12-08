import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { ComputerSummary } from '../shared/contracts.js'
import { transcriptionModelsSchema } from '../shared/transcription-models.js'
import { unreachableTranscriptionModels, type TranscriptionModelsSource } from './speech-model-catalog.js'

const LIST_TIMEOUT_MS = 5_000

export interface TranscriptionModelComputers {
  findComputer(nameOrId: string): ComputerSummary | undefined
  transcriptionModels(computerId: string, signal?: AbortSignal): Promise<unknown>
}

export interface TranscriptionModelRouteOptions {
  /** This hub's own models. */
  local: TranscriptionModelsSource
  computers: TranscriptionModelComputers
  /** The computer that transcribes audio (AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER); this hub when unset. */
  computerName?: string
}

type Target =
  | { kind: 'local' }
  | { kind: 'remote'; computer: ComputerSummary }
  | { kind: 'unavailable'; computerName: string; reason: string }

/**
 * The speech-to-text models of the computer that transcribes for this hub:
 * this hub's own, or a paired computer's through the node API, as live
 * dictation is routed.
 */
export function registerTranscriptionModelRoutes(app: FastifyInstance, options: TranscriptionModelRouteOptions): void {
  app.get('/api/transcription/models', async (_request, reply) => {
    reply.header('cache-control', 'no-store')
    const target = transcriptionTarget(options)
    if (target.kind === 'local') return options.local.snapshot()
    if (target.kind === 'unavailable') return unreachableTranscriptionModels(target.computerName, target.reason)
    const name = target.computer.name
    let reported: unknown
    try {
      reported = await options.computers.transcriptionModels(target.computer.id, AbortSignal.timeout(LIST_TIMEOUT_MS))
    } catch (error) {
      return unreachableTranscriptionModels(name, statusCodeOf(error) === 404
        ? `Update ${name} to see its speech-to-text models`
        : `${name} is offline`)
    }
    const parsed = transcriptionModelsSchema.safeParse(reported)
    if (!parsed.success) {
      return unreachableTranscriptionModels(name, `${name} sent a list of speech-to-text models this hub cannot read`)
    }
    return { ...parsed.data, computerName: name }
  })
}

/** The node API side: only the hub that holds this computer's pairing token, never a browser. */
export function registerNodeTranscriptionModelRoutes(node: FastifyInstance, local: TranscriptionModelsSource): void {
  const hubsOnly = {
    onRequest: async (request: FastifyRequest, reply: FastifyReply) => {
      reply.header('cache-control', 'no-store')
      if (request.headers.origin !== undefined) {
        return reply.code(403).send({ error: 'Browser origins cannot reach node speech-to-text models' })
      }
    },
  }
  node.get('/transcription/models', hubsOnly, async () => local.snapshot())
}

function transcriptionTarget(options: TranscriptionModelRouteOptions): Target {
  const name = options.computerName
  if (!name) return { kind: 'local' }
  const computer = options.computers.findComputer(name)
  if (!computer) return { kind: 'unavailable', computerName: name, reason: `${name} is not paired` }
  if (computer.isLocal) return { kind: 'local' }
  if (!computer.online) {
    return { kind: 'unavailable', computerName: computer.name, reason: `${computer.name} is offline` }
  }
  return { kind: 'remote', computer }
}

function statusCodeOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const statusCode = Reflect.get(error, 'statusCode')
  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600 ? statusCode : undefined
}
