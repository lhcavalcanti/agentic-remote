import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { sameAudioOwnerPin, validateAudioOwner, type AudioOwnerBinding, type AudioOwnerSetting } from '../shared/audio-owners.js'
import type { ComputerSummary } from '../shared/contracts.js'
import { transcriptionModelsSchema } from '../shared/transcription-models.js'
import { unreachableTranscriptionModels, type TranscriptionModelsSource } from './speech-model-catalog.js'

const LIST_TIMEOUT_MS = 5_000

export interface TranscriptionModelComputers {
  listComputers(): ComputerSummary[]
  transcriptionModels(owner: AudioOwnerBinding, signal?: AbortSignal): Promise<unknown>
}

export interface TranscriptionModelRouteOptions {
  /** This hub's own models. */
  local: TranscriptionModelsSource
  computers: TranscriptionModelComputers
  owner: () => AudioOwnerSetting
}

type Target =
  | { kind: 'local'; binding: AudioOwnerBinding }
  | { kind: 'remote'; computer: ComputerSummary; binding: AudioOwnerBinding }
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
    if (target.kind === 'unavailable') return unreachableTranscriptionModels(target.computerName, target.reason)
    let result: { ok: true; value: unknown } | { ok: false; error: unknown }
    try {
      const value = target.kind === 'local' ? await options.local.snapshot()
        : await options.computers.transcriptionModels(target.binding, AbortSignal.timeout(LIST_TIMEOUT_MS))
      result = { ok: true, value }
    } catch (error) {
      result = { ok: false, error }
    }
    const current = validateAudioOwner(options.owner(), options.computers.listComputers())
    if (!current.valid || !sameAudioOwnerPin(target.binding, current.binding)) {
      return reply.code(409).send({ error: 'The Dictation computer changed. Try again.' })
    }
    if (target.kind === 'local') {
      if (!result.ok) throw result.error
      return result.value
    }
    const name = target.computer.name
    if (!result.ok) {
      return unreachableTranscriptionModels(name, statusCodeOf(result.error) === 404
        ? `Update ${name} to see its speech-to-text models`
        : `${name} is offline`)
    }
    const parsed = transcriptionModelsSchema.safeParse(result.value)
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
  const validation = validateAudioOwner(options.owner(), options.computers.listComputers())
  if (!validation.valid) {
    return { kind: 'unavailable', computerName: validation.computerName, reason: validation.message }
  }
  const { computer, binding } = validation
  if (computer.isLocal) return { kind: 'local', binding }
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
