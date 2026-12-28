import { z } from 'zod'

export const forkSessionSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  workspace: z.enum(['same-folder', 'worktree']),
  model: z.string().trim().min(1).max(160).optional(),
  reasoningEffort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).optional(),
  /** Needs the owner's `supportsForkContextTier`; without it the parent's size is kept. */
  contextTier: z.enum(['default', 'long_context']).optional(),
}).strict()

export type ForkSessionInput = z.infer<typeof forkSessionSchema>

/**
 * A fork is answered only once it is made or wholly undone, so any client error
 * but a timeout (408), and a missing fork route (501), refuse it outright unless
 * the answer says otherwise, as when pairing changed mid-fork.
 */
export const FORK_REFUSAL_STATUSES: ReadonlySet<number> = new Set([
  ...Array.from({ length: 100 }, (_, index) => 400 + index).filter((status) => status !== 408),
  501,
])

export function defaultForkTitle(parentTitle: string): string {
  return `${parentTitle.slice(0, 153).replace(/[\uD800-\uDBFF]$/, '')} (fork)`
}
