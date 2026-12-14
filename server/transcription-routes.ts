import type { FastifyInstance } from 'fastify'
import { PINNED_TRANSCRIPTION_PATH, sameAudioOwnerPin, TRANSCRIPTION_OWNER_HEADER, type AudioOwnerPin } from '../shared/audio-owners.js'
import {
  MAX_AUDIO_BYTES,
  TranscriptionError,
  type TranscriptionService,
} from './transcription-service.js'

export const transcriptionMultipartOptions = {
  throwFileSizeLimit: false,
} as const
const PIN_REQUIRED = 'Reload this page before starting a new recording or attaching audio again.'

export async function registerTranscriptionRoutes(
  app: FastifyInstance,
  service: TranscriptionService,
  captureOwner: () => AudioOwnerPin,
): Promise<void> {
  app.get('/api/transcriptions/owner', async (_request, reply) => {
    reply.header('cache-control', 'no-store')
    return { owner: captureOwner() }
  })
  app.post('/api/transcriptions', async () => {
    throw new TranscriptionError(PIN_REQUIRED, 409)
  })
  app.post(PINNED_TRANSCRIPTION_PATH, async (request, reply) => {
    const expectedOwner = parseTranscriptionOwnerHeader(request.headers[TRANSCRIPTION_OWNER_HEADER])
    if (!expectedOwner) {
      throw new TranscriptionError(PIN_REQUIRED, 409)
    }
    if (!sameAudioOwnerPin(expectedOwner, captureOwner())) {
      throw new TranscriptionError('The transcription computer changed. Start a new recording or attach the audio again.', 409)
    }
    const upload = await request.file({
      limits: {
        fields: 0,
        files: 1,
        fileSize: MAX_AUDIO_BYTES,
        parts: 1,
      },
    })
    if (!upload) {
      throw new TranscriptionError('An audio file is required', 400)
    }

    const controller = new AbortController()
    const cancel = () => controller.abort()
    request.raw.once('aborted', cancel)
    reply.raw.once('close', cancel)
    try {
      return await service.transcribe(
        {
          expectedOwner,
          filename: upload.filename,
          mimeType: upload.mimetype,
          stream: upload.file,
          truncated: () => upload.file.truncated,
        },
        controller.signal,
      )
    } finally {
      request.raw.off('aborted', cancel)
      reply.raw.off('close', cancel)
    }
  })
}

export function parseTranscriptionOwnerHeader(header: string | string[] | undefined): AudioOwnerPin | undefined {
  if (header === undefined) return undefined
  if (typeof header === 'string') {
    try {
      const owner: unknown = JSON.parse(decodeURIComponent(header))
      if (typeof owner === 'object' && owner !== null && 'computerId' in owner && 'lifecycleGeneration' in owner) {
        const { computerId, lifecycleGeneration } = owner
        if (typeof computerId === 'string' && computerId &&
          typeof lifecycleGeneration === 'string' && lifecycleGeneration) {
          return { computerId, lifecycleGeneration }
        }
      }
    } catch { /* Invalid selection metadata fails below. */ }
  }
  throw new TranscriptionError('Invalid transcription computer for this recording', 400)
}
