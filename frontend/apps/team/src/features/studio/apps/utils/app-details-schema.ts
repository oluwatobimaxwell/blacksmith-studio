import { z } from 'zod'
import { LAUNCHER_SECTIONS } from './launcher-sections'

const link = z
  .string()
  .trim()
  .max(300, 'At most 300 characters.')
  .refine((value) => value === '' || value.startsWith('https://'), 'An https:// address.')

/** The details as Studio takes them when the app is next bundled: the manifest's own rules. */
export const appDetailsSchema = z.object({
  name: z.string().trim().min(1, 'The app needs a name.').max(60, 'At most 60 characters.'),
  description: z.string().trim().max(4000, 'At most 4000 characters.'),
  label: z.string().trim().min(1, "The menu needs the app's label.").max(100, 'At most 100 characters.'),
  hint: z.string().trim().min(1, 'A few words under the label.').max(100, 'At most 100 characters.'),
  section: z.enum(LAUNCHER_SECTIONS),
  website: link,
  support: link,
})
