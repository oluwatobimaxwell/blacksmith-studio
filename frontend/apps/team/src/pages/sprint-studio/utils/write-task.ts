import { findTask } from './find-task'
import { placeTask } from './place-task'
import type { SprintWrite } from './sprint-write'
import type { SprintTaskValues } from './sprint-form-values'

type TaskWrite = Extract<SprintWrite, { tool: 'add_task' | 'update_task' }> & { key: string }

/** The list with one task the agent wrote: one already there keeps what it left out, and its place unless it moved
 *  it; a new one goes where it put it, or last. What it waits on is named by the form's own keys where it can be. */
export function writeTask(tasks: SprintTaskValues[], write: TaskWrite): SprintTaskValues[] {
  const at = findTask(tasks, write.key)
  const current = at === -1 ? undefined : tasks[at]
  const dependsOn = write.depends_on?.map((key) => tasks[findTask(tasks, key)]?.key ?? key)
  const task: SprintTaskValues = {
    key: current?.key ?? write.key,
    id: current?.id,
    code: current?.code,
    status: current?.status,
    title: write.title ?? current?.title ?? '',
    description: write.description ?? current?.description ?? '',
    priority: write.priority ?? current?.priority ?? 'medium',
    domain: write.domain ?? current?.domain ?? 'generic',
    assigneeUserId: write.assignee_user_id !== undefined ? write.assignee_user_id : (current?.assigneeUserId ?? null),
    dependsOn: dependsOn ?? current?.dependsOn ?? [],
  }
  if (current && write.after === undefined) return tasks.map((each, index) => (index === at ? task : each))
  const rest = tasks.filter((_, index) => index !== at)
  return placeTask(rest, task, write.after ?? '')
}
