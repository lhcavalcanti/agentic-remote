import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { validateAudioOwner, type AudioOwnerBinding, type AudioOwnerSetting } from '../shared/audio-owners.js'
import type { ComputerSummary } from '../shared/contracts.js'
import {
  measureRequestSchema,
  measurementProgressSchema,
  transcriptionModelsSchema,
  type MeasureRequest,
} from '../shared/transcription-models.js'
import { unreachableTranscriptionModels, type TranscriptionModelsSource } from './speech-model-catalog.js'

const LIST_TIMEOUT_MS = 5_000
const MEASURE_TIMEOUT_MS = 15_000

export interface TranscriptionModelComputers {
  listComputers(): ComputerSummary[]
  transcriptionModels(owner: AudioOwnerBinding, signal?: AbortSignal): Promise<unknown>
  measureTranscriptionModel(owner: AudioOwnerBinding, input: MeasureRequest, signal?: AbortSignal): Promise<unknown>
}

export interface TranscriptionModelRouteOptions {
  /** This hub's own models. */
  local: TranscriptionModelsSource
  computers: TranscriptionModelComputers
  owner: () => AudioOwnerSetting
}

type Target =
  | { kind: 'local' }
  | { kind: 'remote'; computer: ComputerSummary; binding: AudioOwnerBinding }
  | { kind: 'unavailable'; computerName: string; reason: string }

/**
 * The speech-to-text models of the computer that transcribes for this hub,
 * and measuring them there: this hub's own, or a paired computer's through
 * the node API, as live dictation is routed.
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
      reported = await options.computers.transcriptionModels(target.binding, AbortSignal.timeout(LIST_TIMEOUT_MS))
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

  app.post('/api/transcription/models/measure', async (request, reply) => {
    reply.header('cache-control', 'no-store')
    const input = measureRequestSchema.parse(request.body)
    const target = transcriptionTarget(options)
    if (target.kind === 'local') {
      return reply.code(202).send({ measuring: await options.local.measure(input.modelId) })
    }
    if (target.kind === 'unavailable') return reply.code(503).send({ error: target.reason })
    const name = target.computer.name
    let started: unknown
    try {
      started = await options.computers.measureTranscriptionModel(
        target.binding,
        input,
        AbortSignal.timeout(MEASURE_TIMEOUT_MS),
      )
    } catch (error) {
      const statusCode = statusCodeOf(error)
      if (statusCode === 404) {
        return reply.code(409).send({ error: `Update ${name} to measure its speech-to-text models` })
      }
      if (statusCode === 400 || statusCode === 409 || statusCode === 503) {
        return reply.code(statusCode).send({ error: messageOf(error) })
      }
      return statusCode === undefined
        ? reply.code(503).send({ error: `${name} is offline` })
        : reply.code(502).send({ error: `${name} could not start the measurement: ${messageOf(error)}` })
    }
    const measuring = measurementProgressSchema.safeParse(
      typeof started === 'object' && started !== null ? Reflect.get(started, 'measuring') : undefined,
    )
    if (!measuring.success) return reply.code(502).send({ error: `${name} did not confirm the measurement` })
    return reply.code(202).send({ measuring: measuring.data })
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
  node.post('/transcription/models/measure', hubsOnly, async (request, reply) => {
    const input = measureRequestSchema.parse(request.body)
    return reply.code(202).send({ measuring: await local.measure(input.modelId) })
  })
}

function transcriptionTarget(options: TranscriptionModelRouteOptions): Target {
  const validation = validateAudioOwner(options.owner(), options.computers.listComputers())
  if (!validation.valid) {
    return { kind: 'unavailable', computerName: validation.computerName, reason: validation.message }
  }
  const { computer, binding } = validation
  if (computer.isLocal) return { kind: 'local' }
  if (!computer.online) {
    return { kind: 'unavailable', computerName: computer.name, reason: `${computer.name} is offline` }
  }
  return { kind: 'remote', computer, binding }
}

function statusCodeOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const statusCode = Reflect.get(error, 'statusCode')
  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600 ? statusCode : undefined
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'request failed'
}
