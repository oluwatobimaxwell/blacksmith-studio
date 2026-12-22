import type { HeadlinePart } from '@/shared/components/headline-parts'

/** The one thing that matters most of how the project stands, the headline being worst first; nothing when all is
 *  well. */
export function headlineWorst(headline: readonly HeadlinePart[]): string | undefined {
  return headline[0]?.text
}
