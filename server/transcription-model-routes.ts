import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { audioOwnerPin, sameAudioOwnerPin, TRANSCRIPTION_OWNER_HEADER, validateAudioOwner, type AudioOwnerBinding, type AudioOwnerSetting } from '../shared/audio-owners.js'
import type { ComputerSummary } from '../shared/contracts.js'
import {
  PINNED_TRANSCRIPTION_MODELS_PATH,
  speechModelFacts,
  speechModelIdSchema,
  TRANSCRIPTION_MODEL_ACTIONS,
  transcriptionModelsSchema,
  type SpeechModelId,
  type TranscriptionModelAction,
} from '../shared/transcription-models.js'
import { unreachableTranscriptionModels, type TranscriptionModelsSource } from './speech-model-catalog.js'
import { ModelManagementRefusal } from './speech-model-downloads.js'
import { parseTranscriptionOwnerHeader } from './transcription-routes.js'

const LIST_TIMEOUT_MS = 5_000
const MANAGE_TIMEOUT_MS = 15_000
const OWNER_CHANGED = 'The Dictation computer changed. Reopen Speech to text and try again.'

/** What Settings can do with a model on the computer that transcribes. */
export interface TranscriptionModelActions {
  download(id: SpeechModelId): Promise<unknown>
  cancelDownload(id: SpeechModelId): Promise<unknown>
  remove(id: SpeechModelId): Promise<unknown>
  use(id: SpeechModelId): Promise<unknown>
}

export interface TranscriptionModelComputers {
  listComputers(): ComputerSummary[]
  transcriptionModels(owner: AudioOwnerBinding, signal?: AbortSignal): Promise<unknown>
  manageTranscriptionModel(
    owner: AudioOwnerBinding,
    action: TranscriptionModelAction,
    modelId: SpeechModelId,
    signal: AbortSignal,
    assertOwner: () => void,
  ): Promise<unknown>
}

/** This computer's models, and what can be done with them where it transcribes. */
export type ManagedTranscriptionModels = TranscriptionModelsSource & { actions?: TranscriptionModelActions }

export interface TranscriptionModelRouteOptions {
  /** This hub's own models. */
  local: ManagedTranscriptionModels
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
    if (!ownerStillSelected(options, target.binding)) {
      return reply.code(409).send({ error: OWNER_CHANGED })
    }
    const owner = audioOwnerPin(target.binding)
    if (target.kind === 'local') {
      if (!result.ok) throw result.error
      return { ...(result.value as Awaited<ReturnType<TranscriptionModelsSource['snapshot']>>), owner }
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
    return { ...parsed.data, computerName: name, owner }
  })

  // Downloading, deleting, and switching models: only from this hub's own page.
  for (const route of TRANSCRIPTION_MODEL_ACTIONS) {
    app.route({
      method: route.method,
      url: `${PINNED_TRANSCRIPTION_MODELS_PATH}/:modelId${route.suffix}`,
      handler: async (request, reply) => {
        reply.header('cache-control', 'no-store')
        // The Host and Origin policy refuses other origins; a request with an empty or no Origin came from no page at all.
        if (!request.headers.origin) {
          return reply.code(403).send({ error: 'Manage speech-to-text models from this hub’s page' })
        }
        const id = modelIdOf(request)
        if (!id) return reply.code(400).send({ error: 'Unknown speech-to-text model' })
        const target = transcriptionTarget(options)
        if (target.kind === 'unavailable') return reply.code(503).send({ error: target.reason })
        const owner = parseTranscriptionOwnerHeader(request.headers[TRANSCRIPTION_OWNER_HEADER])
        if (!owner || !sameAudioOwnerPin(owner, target.binding)) {
          return reply.code(409).send({ error: OWNER_CHANGED })
        }
        const assertOwner = () => {
          if (!ownerStillSelected(options, target.binding)) throw new ModelManagementRefusal(OWNER_CHANGED, 409)
        }
        if (target.kind === 'local') {
          return performLocally(options.local, route, id, reply, { owner, assertOwner })
        }
        const name = target.computer.name
        let answered: unknown
        try {
          answered = await options.computers.manageTranscriptionModel(
            target.binding,
            route.action,
            id,
            AbortSignal.timeout(MANAGE_TIMEOUT_MS),
            assertOwner,
          )
          assertOwner()
        } catch (error) {
          const statusCode = statusCodeOf(error)
          if (statusCode === 404) return reply.code(409).send({ error: `Update ${name} to manage its speech-to-text models` })
          if (statusCode === 400 || statusCode === 409 || statusCode === 503 || statusCode === 507) {
            return reply.code(statusCode).send({ error: messageOf(error) })
          }
          return statusCode === undefined
            ? reply.code(503).send({ error: `${name} is offline` })
            : reply.code(502).send({ error: `${name} could not ${route.verb} ${speechModelFacts(id).name}: ${messageOf(error)}` })
        }
        const parsed = transcriptionModelsSchema.safeParse(answered)
        if (!parsed.success) {
          return reply.code(502).send({ error: `${name} sent a list of speech-to-text models this hub cannot read` })
        }
        return reply.code(route.status).send({ ...parsed.data, computerName: name, owner })
      },
    })
  }
}

/** The node API side: only the hub that holds this computer's pairing token, never a browser. */
export function registerNodeTranscriptionModelRoutes(node: FastifyInstance, local: ManagedTranscriptionModels): void {
  const hubsOnly = {
    onRequest: async (request: FastifyRequest, reply: FastifyReply) => {
      reply.header('cache-control', 'no-store')
      if (request.headers.origin !== undefined) {
        return reply.code(403).send({ error: 'Browser origins cannot reach node speech-to-text models' })
      }
    },
  }
  node.get('/transcription/models', hubsOnly, async () => local.snapshot())
  for (const route of TRANSCRIPTION_MODEL_ACTIONS) {
    node.route({
      method: route.method,
      url: `/transcription/models/:modelId${route.suffix}`,
      ...hubsOnly,
      handler: async (request, reply) => {
        const id = modelIdOf(request)
        if (!id) return reply.code(400).send({ error: 'Unknown speech-to-text model' })
        return performLocally(local, route, id, reply)
      },
    })
  }
}

async function performLocally(
  local: ManagedTranscriptionModels,
  route: (typeof TRANSCRIPTION_MODEL_ACTIONS)[number],
  id: SpeechModelId,
  reply: FastifyReply,
  pinned?: { owner: ReturnType<typeof audioOwnerPin>; assertOwner: () => void },
) {
  const actions = local.actions
  if (!actions) {
    const { computerName } = await local.snapshot()
    return reply.code(409).send({ error: `${computerName} does not transcribe, so it has no speech-to-text models to manage` })
  }
  try {
    switch (route.action) {
      case 'download': await actions.download(id); break
      case 'cancel-download': await actions.cancelDownload(id); break
      case 'delete': await actions.remove(id); break
      case 'use': await actions.use(id); break
    }
    const listed = await local.snapshot()
    pinned?.assertOwner()
    return reply.code(route.status).send(pinned ? { ...listed, owner: pinned.owner } : listed)
  } catch (error) {
    if (error instanceof ModelManagementRefusal) return reply.code(error.statusCode).send({ error: error.message })
    throw error
  }
}

function ownerStillSelected(options: TranscriptionModelRouteOptions, owner: AudioOwnerBinding): boolean {
  const current = validateAudioOwner(options.owner(), options.computers.listComputers())
  return current.valid && sameAudioOwnerPin(owner, current.binding)
}

function modelIdOf(request: FastifyRequest): SpeechModelId | undefined {
  const parsed = speechModelIdSchema.safeParse((request.params as { modelId?: unknown }).modelId)
  return parsed.success ? parsed.data : undefined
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

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'request failed'
}
