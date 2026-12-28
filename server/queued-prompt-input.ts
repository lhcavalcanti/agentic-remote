import { z } from 'zod'

const MAX_PROMPT_LENGTH = 200_000
const promptContent = z.string().max(MAX_PROMPT_LENGTH)

// Two bounded strings, up to six JSON bytes per UTF-16 unit, plus the envelope.
export const CONFIRMED_QUEUE_BODY_LIMIT = 2 * MAX_PROMPT_LENGTH * 6 + 1024

export const updateQueuedPromptSchema = z.object({
  content: promptContent.refine((content) => content.trim().length > 0, 'Message cannot be blank'),
})

/** Skip it on a held queue: names the failure it answers, as a send would. */
export const skipFailedPromptSchema = z.object({ failedAt: z.string().min(1).max(64) })

/** Stop: `hold` keeps what is waiting until the reader lets it go (#1170). */
export const cancelSessionSchema = z.object({ hold: z.boolean().optional() })

/** Lets go of the queue the Stop at `stoppedAt` holds. */
export const releaseQueueStopSchema = z.object({ stoppedAt: z.string().min(1).max(64) })

export const dispatchConfirmedQueuedPromptSchema = updateQueuedPromptSchema.extend({
  expectedContent: promptContent,
})
