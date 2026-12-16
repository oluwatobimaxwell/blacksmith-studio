import type { ArchetypeEnum } from '@blacksmith/api'
import { ARCHETYPE_LABEL } from '@blacksmith/common'

export { ARCHETYPE_LABEL }

/** Label for an archetype value, falling back to the raw value when
 *  unknown (an enum added on the backend before the frontend caught
 *  up). */
export function getArchetypeLabel(value: string): string {
  return ARCHETYPE_LABEL[value as ArchetypeEnum] ?? value
}

/** Both halves of a training identity as one line, skipping whichever
 *  is missing. The panels that show this are summaries of a settled
 *  answer, and half an answer reads as a bug. */
export function identitySummary(archetype: string | null | undefined, focusLabel: string): string {
  return [archetype ? getArchetypeLabel(archetype) : '', focusLabel].filter(Boolean).join(' · ')
}
