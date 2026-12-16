import { z } from 'zod'

export const accountSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required').max(60, 'Keep it under 60 characters'),
  last_name: z.string().trim().max(60, 'Keep it under 60 characters'),
})

export type AccountFormValues = z.infer<typeof accountSchema>
