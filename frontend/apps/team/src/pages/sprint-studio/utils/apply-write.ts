import { removeTask } from './remove-task'
import type { SprintFormValues } from './sprint-form-values'
import type { SprintWrite } from './sprint-write'
import { writeTask } from './write-task'

/** The plan with one of the agent's writes in it. Only the parts it wrote change, so what the team wrote elsewhere
 *  stays. A write with no key saved another task, and changes nothing here. */
export function applyWrite(values: SprintFormValues, write: SprintWrite): SprintFormValues {
  switch (write.tool) {
    case 'update_sprint':
      return {
        ...values,
        name: write.name ?? values.name,
        startDate: write.start_date ?? values.startDate,
        endDate: write.end_date ?? values.endDate,
        goal: write.goal ?? values.goal,
        brief: write.brief ?? values.brief,
      }
    case 'add_task':
    case 'update_task':
      return write.key ? { ...values, tasks: writeTask(values.tasks, { ...write, key: write.key }) } : values
    case 'remove_task':
      return write.key ? { ...values, tasks: removeTask(values.tasks, write.key) } : values
  }
}
