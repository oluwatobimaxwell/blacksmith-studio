import type { TaskDocument } from '@blacksmith/api'
import type { TaskFormValues } from './task-form-values'

/** The task as saved, as its document holds it; a new task starts blank, at medium priority and generic work. */
export function documentToValues(document: TaskDocument): TaskFormValues {
  const task = document.task
  return {
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? 'medium',
    domain: task?.domain ?? 'generic',
    assigneeUserId: task?.assignee_user ?? null,
    needsDesignReview: task?.needs_design_review ?? null,
    waitsOn: task?.waits_on ?? [],
  }
}
