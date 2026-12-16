import { z } from 'zod'

const CODE_REGEX = /^[A-Z][A-Z0-9_]{1,11}$/

export const generalSchema = z.object({
  name: z.string().trim().min(1, 'Give your project a name').max(100, 'Keep it under 100 characters'),
  description: z.string().trim().max(2000, 'Keep it under 2000 characters'),
  code: z
    .string()
    .trim()
    .regex(CODE_REGEX, '2–12 chars, uppercase letters, digits or underscores, starting with a letter'),
})

export type GeneralFormValues = z.infer<typeof generalSchema>
