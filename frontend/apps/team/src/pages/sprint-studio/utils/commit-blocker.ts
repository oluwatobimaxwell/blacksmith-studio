import type { SprintFormValues } from './sprint-form-values'

/** What stops a draft being committed, said to fix it; null when it can be. */
export function commitBlocker(values: Pick<SprintFormValues, 'goal' | 'tasks'>): string | null {
  if (!values.goal.trim()) return 'Give the sprint a goal before committing it.'
  if (values.tasks.length === 0) return 'Add at least one task before committing the sprint.'
  return null
}
