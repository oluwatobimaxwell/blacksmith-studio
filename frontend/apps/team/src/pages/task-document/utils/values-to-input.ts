import type { TaskDocumentInputRequest } from '@blacksmith/api'
import type { TaskFormValues } from './task-form-values'

/** The document's values as the save takes them. */
export function valuesToInput(values: TaskFormValues): TaskDocumentInputRequest {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    priority: values.priority,
    domain: values.domain,
    assignee_user: values.assigneeUserId,
    needs_design_review: values.needsDesignReview,
    waits_on: values.waitsOn,
  }
}
