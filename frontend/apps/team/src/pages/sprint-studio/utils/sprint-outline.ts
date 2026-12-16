import type { FieldErrors } from 'react-hook-form'
import type { DocumentOutlineItem } from '@blacksmith/common/document-editor'
import type { SprintFormValues } from './sprint-form-values'
import { SPRINT_SECTIONS } from './sprint-sections'

/** The sprint's sections as the contents rail lists them: whether each is written, how many tasks beside Tasks, and
 *  a mark on any that fails. */
export function sprintOutline(
  values: Pick<SprintFormValues, 'goal' | 'brief' | 'tasks'>,
  errors: FieldErrors<SprintFormValues>,
): DocumentOutlineItem[] {
  const written = { goal: !!values.goal.trim(), brief: !!values.brief.trim(), tasks: values.tasks.length > 0 }
  return SPRINT_SECTIONS.map((section) => ({
    id: section.id,
    label: section.title,
    hint: section.id === 'tasks' ? values.tasks.length : undefined,
    isComplete: written[section.id],
    hasError: section.fields.some((field) => field in errors),
  }))
}
