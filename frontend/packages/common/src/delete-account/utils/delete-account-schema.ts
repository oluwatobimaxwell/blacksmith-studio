import { z } from 'zod'

/** What the leaving form holds: why, anything more, and their email typed to confirm. */
export const deleteAccountSchema = z
  .object({
    reason: z.string().min(1, 'Pick the reason closest to yours.'),
    details: z.string().max(2000, 'Keep it to 2,000 characters.'),
    confirmEmail: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.reason === 'other' && !values.details.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['details'],
        message: 'Tell us a little about why you are leaving.',
      })
    }
  })

export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>

export const EMPTY_DELETE_ACCOUNT: DeleteAccountValues = { reason: '', details: '', confirmEmail: '' }
