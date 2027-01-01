import { parseStepRecord, stepText } from './step-record'

/** The kind of a step holding the agent's task list: the whole list, each time it changes. */
export const TODO_STEP_KIND = 'todo'

const TODO_STATUSES = ['pending', 'in_progress', 'completed'] as const

export type TodoStatus = (typeof TODO_STATUSES)[number]

/** One task of the agent's list for its turn. */
export interface TodoTask {
  id: string
  /** What it is, as a task: "Add the retry to the webhook". */
  subject: string
  /** What it is while under way: "Adding the retry to the webhook"; '' when the agent gave none. */
  activeForm: string
  status: TodoStatus
}

/** A `todo` step: which of the session's lists it is, counted from 1, and its tasks in the agent's order. */
export interface TodoList {
  list: number
  tasks: TodoTask[]
}

/** The list kept on a `todo` step, or null when the line is not one. A task with no words is left out, and one with a
 *  state Studio does not know is still to do. */
export function parseTodoStep(line: string): TodoList | null {
  const record = parseStepRecord(line)
  const tasks = record?.tasks
  if (!Array.isArray(tasks)) return null
  const list = typeof record?.list === 'number' ? record.list : 1
  return {
    list,
    tasks: tasks.flatMap((raw, index) => {
      const task = (raw ?? {}) as Record<string, unknown>
      const subject = stepText(task.subject)
      if (!subject) return []
      const status = TODO_STATUSES.find((each) => each === task.status) ?? 'pending'
      return [{ id: stepText(task.id) || String(index + 1), subject, activeForm: stepText(task.active_form), status }]
    }),
  }
}
