import { z } from 'zod'
import { OrganizationKindEnum } from '@blacksmith/api'

export const workspaceSetupSchema = z
  .object({
    kind: z.nativeEnum(OrganizationKindEnum),
    name: z.string().trim(),
    billingEmail: z.string().trim(),
  })
  .superRefine((values, ctx) => {
    if (values.kind === 'personal') return
    if (!values.name) {
      ctx.addIssue({ code: 'custom', path: ['name'], message: 'Give the workspace a name.' })
    }
    if (!z.string().email().safeParse(values.billingEmail).success) {
      ctx.addIssue({ code: 'custom', path: ['billingEmail'], message: 'Enter the email invoices should go to.' })
    }
  })

export type WorkspaceSetupValues = z.infer<typeof workspaceSetupSchema>
