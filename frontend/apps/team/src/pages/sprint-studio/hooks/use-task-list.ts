import { useWatch } from 'react-hook-form'
import { emptyTask } from '../utils/empty-task'
import { neededBy } from '../utils/needed-by'
import { taskLabel } from '../utils/task-label'
import type { SprintDocument } from './use-sprint-document'

/** The tasks step's list: add, move and remove tasks, and which others each can wait on. Removing a task takes it
 *  out of every task that waited on it. */
export function useTaskList(sprint: SprintDocument) {
  const { form, tasks } = sprint
  const values = useWatch({ control: form.control, name: 'tasks' })

  return {
    fields: tasks.fields,
    add: () => tasks.append(emptyTask(), { shouldFocus: true }),
    moveUp: (index: number) => {
      if (index > 0) tasks.move(index, index - 1)
    },
    moveDown: (index: number) => {
      if (index < tasks.fields.length - 1) tasks.move(index, index + 1)
    },
    remove: (index: number) => {
      const gone = values[index]?.key
      values.forEach((task, at) => {
        if (at !== index && gone && task.dependsOn.includes(gone)) {
          form.setValue(
            `tasks.${at}.dependsOn`,
            task.dependsOn.filter((key) => key !== gone),
            { shouldDirty: true },
          )
        }
      })
      tasks.remove(index)
    },
    /** The task at a place in the list, as it reads now. */
    at: (index: number) => values[index],
    /** The tasks that wait on the one named `key`, as the list labels them. */
    neededBy: (key: string) => neededBy(values, key),
    /** Every other task, numbered as the list shows it, for a task to wait on. */
    othersThan: (key: string) =>
      values.flatMap((task, index) =>
        task.key === key ? [] : [{ value: task.key, number: index + 1, label: taskLabel(index, task.title) }],
      ),
  }
}
