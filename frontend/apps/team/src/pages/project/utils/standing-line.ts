import type { HeadlinePart } from '@/shared/components/headline-parts'

/** The facts that matter, worst first, as one line of words: "3 high threats open · Sprint 7 behind". */
export function standingLine(parts: readonly HeadlinePart[]): string {
  return parts.map((part) => part.text).join(' · ')
}
