import { z } from 'zod'

const promptContent = z.string().max(200_000)

export const updateQueuedPromptSchema = z.object({
  content: promptContent.refine((content) => content.trim().length > 0, 'Message cannot be blank'),
})

export const dispatchConfirmedQueuedPromptSchema = updateQueuedPromptSchema.extend({
  expectedContent: promptContent,
})
