import { z } from 'zod'

export const orgGeneralSchema = z.object({
  name: z.string().min(1, 'Give the organisation a name.').max(200, 'Keep it under 200 characters.'),
  billing_email: z.string().email('That doesn’t look like an email.'),
  interview_required: z.boolean(),
})

export type OrgGeneralFormValues = z.infer<typeof orgGeneralSchema>
