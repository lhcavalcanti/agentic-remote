import { z } from 'zod'
import { PLAN_APPROVAL_ACTIONS, USER_INPUT_ARRAY_LIMIT, USER_INPUT_TEXT_LIMIT } from '../shared/contracts.js'

const userInputValueSchema = z.union([
  z.string().max(USER_INPUT_TEXT_LIMIT),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().max(USER_INPUT_TEXT_LIMIT)).max(USER_INPUT_ARRAY_LIMIT),
])

export const userInputReplySchema = z.object({
  answer: z.string().default(''),
  wasFreeform: z.boolean().default(false),
  answers: z.array(z.string().max(USER_INPUT_TEXT_LIMIT).refine((value) => value.trim().length > 0)).min(1).max(USER_INPUT_ARRAY_LIMIT).optional(),
  values: z.record(z.string(), userInputValueSchema).optional(),
  action: z.enum(['accept', 'decline', 'cancel']).optional(),
  planAction: z.enum(PLAN_APPROVAL_ACTIONS).optional(),
}).transform((input) => input.wasFreeform ? { ...input, answer: input.answer.trim() } : input)
  .refine(({ answer }) => answer.length <= USER_INPUT_TEXT_LIMIT, {
    path: ['answer'],
    message: `Answer must have at most ${USER_INPUT_TEXT_LIMIT} characters`,
  })
