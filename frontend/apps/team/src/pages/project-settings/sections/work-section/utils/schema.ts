import { z } from 'zod'
import { QaPerformedByEnum } from '@blacksmith/api'

// Keyed as the API names them: these values go out as the PATCH body
// unchanged, so a camelCase key here would silently save nothing.
export const workSchema = z.object({
  ai_teammates_enabled: z.boolean(),
  qa_enabled: z.boolean(),
  qa_performed_by: z.enum([QaPerformedByEnum.OWNER, QaPerformedByEnum.AI]),
  design_review_enabled: z.boolean(),
  test_environment_url: z.union([
    z.literal(''),
    z.string().trim().url('Enter the full address, such as https://staging.example.com.'),
  ]),
})

export type WorkFormValues = z.infer<typeof workSchema>
