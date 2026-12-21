import { z } from 'zod'
import type { SteerMessageInput } from '../shared/contracts.js'
import type { SessionService } from './session-service.js'

export const steerMessageSchema = z.object({
  content: z.string().max(200_000).refine((text) => text.trim().length > 0 && !text.trimStart().startsWith('/')),
  expectedForegroundTurnId: z.string().min(1).max(200).regex(/^\S+$/),
}).strict()

export function steerOnOwner(service: SessionService, sessionId: string, input: SteerMessageInput) {
  if (!service.steerMessage) {
    throw Object.assign(new Error('This provider cannot steer a specific foreground turn. Use Queue instead.'), {
      statusCode: 409, uncertainDelivery: false,
    })
  }
  return service.steerMessage(sessionId, input)
}
