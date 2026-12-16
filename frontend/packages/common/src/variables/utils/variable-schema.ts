import { zodResolver } from '@hookform/resolvers/zod'
import type { Resolver } from 'react-hook-form'
import { z } from 'zod'

const NAME = /^[A-Z_][A-Z0-9_]*$/

/** What every variable must be: the same rules the server applies, so most mistakes show before saving. */
export const variableFields = {
  key: z
    .string()
    .trim()
    .min(1, 'Give it a name')
    .max(128, 'Keep the name under 128 characters')
    .regex(NAME, 'Capital letters, digits and underscores, starting with a letter or underscore'),
  value: z.string().max(32 * 1024, 'Keep the value under 32 KB'),
  is_secret: z.boolean(),
}

/** A preview's: where it applies, and frontend names reaching the browser. */
export const previewVariableSchema = z
  .object({ scope: z.enum(['backend', 'frontend']), ...variableFields })
  .superRefine((values, context) => {
    if (values.scope !== 'frontend') return
    if (!values.key.startsWith('VITE_')) {
      context.addIssue({
        code: 'custom',
        path: ['key'],
        message: 'Frontend names must start with VITE_ to reach the browser',
      })
    }
  })

/** An environment's: shared by every environment, or its own. */
export const environmentVariableSchema = z.object({ scope: z.enum(['shared', 'own', 'target']), ...variableFields })

export type VariableFormValues<S extends string = string> = { scope: S; key: string; value: string; is_secret: boolean }

/** Each schema as the shared add form reads it, whose scope is any text. */
export const previewVariableResolver = zodResolver(previewVariableSchema) as unknown as Resolver<VariableFormValues>
export const environmentVariableResolver = zodResolver(
  environmentVariableSchema,
) as unknown as Resolver<VariableFormValues>
