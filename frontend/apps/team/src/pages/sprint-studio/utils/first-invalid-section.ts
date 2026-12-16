import type { FieldErrors } from 'react-hook-form'
import { SPRINT_SECTIONS, type SprintSectionId } from './sprint-sections'
import type { SprintFormValues } from './sprint-form-values'

/** The first section holding a field that failed its check, or null when it sits above them: the title or the
 *  dates. */
export function firstInvalidSection(errors: FieldErrors<SprintFormValues>): SprintSectionId | null {
  return SPRINT_SECTIONS.find((section) => section.fields.some((field) => field in errors))?.id ?? null
}
