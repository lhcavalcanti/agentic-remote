import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type { ComputerManager } from './computer-manager.js'
import { PushNotificationService } from './push-notification-service.js'

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(4096),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1).max(4096),
    auth: z.string().min(1).max(4096),
  }),
})

const deviceLabelSchema = z.string()
  .trim()
  .min(1)
  .refine((value) => [...value].length <= 64, {
    message: 'Device labels must be at most 64 characters',
  })
  .refine((value) => ![...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? -1
    return codePoint < 32 || (codePoint >= 127 && codePoint <= 159)
  }), {
    message: 'Device labels cannot contain control characters',
  })

const enrollDeviceSchema = z.object({
  subscription: subscriptionSchema,
  label: deviceLabelSchema.optional(),
}).strict()

const claimDeviceSchema = enrollDeviceSchema

const refreshDeviceSchema = z.object({
  grant: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  subscription: subscriptionSchema,
}).strict()

const deviceParamsSchema = z.object({
  managementId: z.string().uuid(),
})

const deviceUpdateSchema = z.object({
  label: deviceLabelSchema.optional(),
  generic: z.boolean().optional(),
}).strict().refine((value) => value.label !== undefined || value.generic !== undefined, {
  message: 'At least one device setting must be provided',
})

const unsubscribeSchema = z.object({
  endpoint: z.string().url().max(4096),
})

const sessionMuteSchema = z.object({
  computerId: z.string().min(1).max(256),
  sessionId: z.string().min(1).max(256),
  muted: z.boolean(),
})

const testNotificationSchema = z.object({
  confirm: z.literal(true),
})

export async function registerPushRoutes(
  app: FastifyInstance,
  push: PushNotificationService,
  manager?: Pick<ComputerManager, 'computerPairingGeneration' | 'withComputerPairingExclusive'>,
): Promise<void> {
  app.get('/api/push/public-key', async () => ({
    publicKey: push.publicKey(),
  }))

  app.get('/api/push/devices', async (_request, reply) => {
    reply.header('cache-control', 'no-store')
    return { devices: push.devices() }
  })

  app.post('/api/push/devices', async (request, reply) => {
    const input = enrollDeviceSchema.parse(request.body)
    const device = await push.enrollDevice(input.subscription, input.label)
    return reply.code(device.created ? 201 : 200).send(device)
  })

  app.post('/api/push/devices/claim', async (request) => {
    const input = claimDeviceSchema.parse(request.body)
    const enrollment = await push.claimDevice(input.subscription, input.label)
    return { enrollment: enrollment ?? null }
  })

  app.post('/api/push/devices/:managementId/refresh', async (request, reply) => {
    const { managementId } = deviceParamsSchema.parse(request.params)
    const input = refreshDeviceSchema.parse(request.body)
    await push.refreshDevice(managementId, input.grant, input.subscription)
    return reply.code(204).send()
  })

  app.patch('/api/push/devices/:managementId', async (request, reply) => {
    const { managementId } = deviceParamsSchema.parse(request.params)
    const input = deviceUpdateSchema.parse(request.body)
    await push.updateDevice(managementId, input)
    return reply.code(204).send()
  })

  app.delete('/api/push/devices/:managementId', async (request, reply) => {
    const { managementId } = deviceParamsSchema.parse(request.params)
    await push.revokeDevice(managementId)
    return reply.code(204).send()
  })

  app.post('/api/push/subscriptions', async (request, reply) => {
    await push.subscribe(subscriptionSchema.parse(request.body))
    return reply.code(201).send({ ok: true })
  })

  app.delete('/api/push/subscriptions', async (request, reply) => {
    const input = unsubscribeSchema.parse(request.body)
    await push.unsubscribe(input.endpoint)
    return reply.code(204).send()
  })

  app.get('/api/push/settings', async () => push.settings())

  const sessionMute = async (request: FastifyRequest, requireGeneration: boolean) => {
    const { computerId, sessionId, muted } = sessionMuteSchema.parse(request.body)
    const generation = z.string().min(1).max(200).optional()
      .parse(request.headers['x-agentic-remote-pairing-generation'])
    if (!requireGeneration && generation === undefined) return push.setSessionMuted(computerId, sessionId, muted)
    const changed = () => Object.assign(new Error('The computer pairing changed. Reload before changing notifications.'), {
      statusCode: 409, uncertainDelivery: false,
    })
    if (generation === undefined || !manager) throw changed()
    return manager.withComputerPairingExclusive(computerId, async () => {
      if (manager.computerPairingGeneration(computerId) !== generation) throw changed()
      return push.setSessionMuted(computerId, sessionId, muted)
    })
  }

  app.put('/api/push/session-mute', request => sessionMute(request, false))
  // A client requiring pairing enforcement must not hit a legacy hub that ignores the header.
  app.put('/api/push/session-mute/confirmed', request => sessionMute(request, true))

  app.post('/api/push/test', async (request) => {
    testNotificationSchema.parse(request.body)
    return push.sendTestNotification()
  })
}
