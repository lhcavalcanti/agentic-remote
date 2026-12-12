import { z } from 'zod'

export const forkSessionSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  workspace: z.enum(['same-folder', 'worktree']),
  model: z.string().trim().min(1).max(160).optional(),
  reasoningEffort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).optional(),
}).strict()

export type ForkSessionInput = z.infer<typeof forkSessionSchema>
