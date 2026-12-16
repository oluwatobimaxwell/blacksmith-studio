import { z } from 'zod'
import { EnvironmentKindEnum } from '@blacksmith/api'

/** An environment's name, required, its type, and the branch it deploys: empty for the default one. */
export const environmentGeneralSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name.'),
  kind: z.nativeEnum(EnvironmentKindEnum),
  branch: z.string(),
})

export type EnvironmentGeneralValues = z.infer<typeof environmentGeneralSchema>
