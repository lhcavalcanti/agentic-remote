import { z } from 'zod'
import { USER_INPUT_ARRAY_LIMIT } from '../shared/contracts.js'

const userInputValueSchema = z.union([
  z.string().max(20_000),
  z.number().finite(),
  z.boolean(),
  z.array(z.string().max(20_000)).max(USER_INPUT_ARRAY_LIMIT),
])

export const userInputReplySchema = z.object({
  answer: z.string().default(''),
  wasFreeform: z.boolean().default(false),
  answers: z.array(z.string().max(20_000).refine((value) => value.trim().length > 0)).min(1).max(USER_INPUT_ARRAY_LIMIT).optional(),
  values: z.record(z.string(), userInputValueSchema).optional(),
  action: z.enum(['accept', 'decline', 'cancel']).optional(),
}).transform((input) => input.wasFreeform ? { ...input, answer: input.answer.trim() } : input)
  .refine(({ answer }) => answer.length <= 20_000, {
    path: ['answer'],
    message: 'Answer must have at most 20000 characters',
  })
