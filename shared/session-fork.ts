import { z } from 'zod'
import { launchIdentitySchema } from './launch-identity.js'

export const forkSessionSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  workspace: z.enum(['same-folder', 'worktree']),
  model: z.string().trim().min(1).max(160).optional(),
  reasoningEffort: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).optional(),
  /** Needs the owner's `supportsForkContextTier`; without it the parent's size is kept. */
  contextTier: z.enum(['default', 'long_context']).optional(),
  /** Needs the owner's `supportsForkLaunchIdentity`; a retry with it finds the fork it made. */
  launchId: launchIdentitySchema.optional(),
}).strict()

export type ForkSessionInput = z.infer<typeof forkSessionSchema>

export function defaultForkTitle(parentTitle: string): string {
  return `${parentTitle.slice(0, 153).replace(/[\uD800-\uDBFF]$/, '')} (fork)`
}
