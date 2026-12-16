import type { TaskFormValues } from './task-form-values'
import type { TaskWrite } from './task-write'

/** The task with one of the agent's writes in it. Only the parts it wrote change, so what the team wrote elsewhere
 *  stays. */
export function applyTaskWrite(values: TaskFormValues, write: TaskWrite): TaskFormValues {
  return {
    ...values,
    title: write.title ?? values.title,
    priority: write.priority ?? values.priority,
    domain: write.domain ?? values.domain,
    assigneeUserId: write.assignee_user_id === undefined ? values.assigneeUserId : write.assignee_user_id,
    description: write.description ?? values.description,
    waitsOn: write.depends_on ?? values.waitsOn,
  }
}
