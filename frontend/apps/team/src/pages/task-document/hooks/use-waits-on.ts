import { useWatch, type UseFormReturn } from 'react-hook-form'
import type { TaskDocument } from '@blacksmith/api'
import { useLinkedTaskRows } from '@blacksmith/common/task-links'
import { linkedTasks } from '../utils/linked-tasks'
import type { TaskFormValues } from '../utils/task-form-values'
import { waitsOnOptions } from '../utils/waits-on-options'

/** What the task waits on as it reads now, and what waits on it as saved, each a link with its hover preview; and
 *  the other tasks on the sprint to choose from. */
export function useWaitsOn(document: TaskDocument, form: UseFormReturn<TaskFormValues>) {
  const chosen = useWatch({ control: form.control, name: 'waitsOn' })
  const waitsOn = linkedTasks(document.others, chosen)
  const neededBy = linkedTasks(document.others, document.task?.needed_by ?? [])
  const rows = useLinkedTaskRows({ sprint: document.sprint_id, waits_on: waitsOn, needed_by: neededBy })
  return { options: waitsOnOptions(document.others), waitsOn, neededBy, rows }
}
