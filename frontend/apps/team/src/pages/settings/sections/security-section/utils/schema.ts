import { z } from 'zod'

export const passwordSchema = z
  .object({
    old_password: z.string().min(1, 'Enter your current password'),
    new_password: z.string().min(8, 'At least 8 characters').max(128, 'Keep it under 128 characters'),
    confirm_password: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.new_password === v.confirm_password, {
    message: "Passwords don't match",
    path: ['confirm_password'],
  })
  .refine((v) => v.new_password !== v.old_password, {
    message: 'New password must be different from your current one',
    path: ['new_password'],
  })

export type PasswordFormValues = z.infer<typeof passwordSchema>
