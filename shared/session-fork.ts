import { z } from 'zod'

export const forkSessionSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  workspace: z.enum(['same-folder', 'worktree']),
  model: z.string().trim().min(1).max(160).optional(),
  reasoningEffort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).optional(),
}).strict()

export type ForkSessionInput = z.infer<typeof forkSessionSchema>

export function defaultForkTitle(parentTitle: string): string {
  return `${parentTitle.slice(0, 153).replace(/[\uD800-\uDBFF]$/, '')} (fork)`
}
