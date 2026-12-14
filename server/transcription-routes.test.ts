import fastifyMultipart from '@fastify/multipart'
import Fastify from 'fastify'
import { describe, expect, it, vi } from 'vitest'
import { TRANSCRIPTION_OWNER_HEADER } from '../shared/audio-owners.js'
import {
  registerTranscriptionRoutes,
  transcriptionMultipartOptions,
} from './transcription-routes.js'
import type {
  AudioUpload,
  TranscriptionService,
} from './transcription-service.js'

function multipartAudio(
  filename: string,
  mimeType: string,
  content: string,
): { boundary: string; payload: Buffer } {
  const boundary = 'agentic-remote-test-boundary'
  const payload = Buffer.from(
    [
      `--${boundary}`,
      `Content-Disposition: form-data; name="audio"; filename="${filename}"`,
      `Content-Type: ${mimeType}`,
      '',
      content,
      `--${boundary}--`,
      '',
    ].join('\r\n'),
  )
  return { boundary, payload }
}

describe('transcription routes', () => {
  it('streams one audio file with the captured pairing', async () => {
    const owner = { computerId: 'original-pairing', lifecycleGeneration: 'old-generation' }
    const transcribe = vi.fn(async (upload: AudioUpload) => {
      const chunks: Buffer[] = []
      for await (const chunk of upload.stream) {
        chunks.push(Buffer.from(chunk))
      }
      expect(Buffer.concat(chunks).toString()).toBe('audio data')
      expect(upload.filename).toBe('idea.m4a')
      expect(upload.mimeType).toBe('audio/x-m4a')
      expect(upload.expectedOwner).toEqual(owner)
      return { transcript: 'An idea', durationSeconds: 4 }
    })
    const service: TranscriptionService = {
      initialize: vi.fn(async () => undefined),
      stop: vi.fn(async () => undefined),
      transcribe,
    }
    const app = Fastify({ logger: false })
    await app.register(fastifyMultipart, transcriptionMultipartOptions)
    await registerTranscriptionRoutes(app, service, () => owner)
    const { boundary, payload } = multipartAudio(
      'idea.m4a',
      'audio/x-m4a',
      'audio data',
    )

    const pin = (await app.inject('/api/transcriptions/owner')).json().owner
    const response = await app.inject({
      method: 'POST',
      url: '/api/transcriptions/pinned',
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        [TRANSCRIPTION_OWNER_HEADER]: encodeURIComponent(JSON.stringify(pin)),
      },
      payload,
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      transcript: 'An idea',
      durationSeconds: 4,
    })
    expect(transcribe).toHaveBeenCalledOnce()
    await app.close()
  })

  it.each(['missing', 'stale'])('refuses a %s capture pin before trying to read multipart audio', async (kind) => {
    const original = { computerId: 'original-pairing', lifecycleGeneration: 'old-generation' }
    let owner = original
    const transcribe = vi.fn()
    const app = Fastify({ logger: false })
    try {
      await app.register(fastifyMultipart, transcriptionMultipartOptions)
      await registerTranscriptionRoutes(app, { initialize: vi.fn(), stop: vi.fn(), transcribe }, () => owner)
      const { owner: captured } = (await app.inject('/api/transcriptions/owner')).json()
      owner = { ...original, lifecycleGeneration: 'new-generation' }

      const response = await app.inject({
        method: 'POST',
        url: '/api/transcriptions/pinned',
        // There is no multipart body: refusing the pin must take priority.
        headers: kind === 'stale'
          ? { [TRANSCRIPTION_OWNER_HEADER]: encodeURIComponent(JSON.stringify(captured)) }
          : {},
      })
      expect(response.statusCode).toBe(409)
      expect(transcribe).not.toHaveBeenCalled()
    } finally {
      await app.close()
    }
  })
})
