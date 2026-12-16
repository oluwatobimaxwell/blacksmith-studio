import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useTasksList } from '../../queries/tasks'
import { useTaskRuns, type TaskRunRow } from '../../task-runs'

/** The tasks a task is linked to, in full and with the run a teammate has on each, by id: what their hover previews
 *  show. Read from the sprint's task list, which the task page already holds for its own navigation. */
export function useLinkedTaskRows(
  task: Pick<Task, 'sprint' | 'waits_on' | 'needed_by'> | undefined,
): ReadonlyMap<string, TaskRunRow> {
  const list = useTasksList({
    sprintId: task?.sprint,
    enabled: !!task && task.waits_on.length + task.needed_by.length > 0,
  })
  const linked = useMemo(() => {
    const ids = new Set([...(task?.waits_on ?? []), ...(task?.needed_by ?? [])].map((link) => link.id))
    return (list.data?.results ?? []).filter((each) => ids.has(each.id))
  }, [list.data, task?.waits_on, task?.needed_by])
  const rows = useTaskRuns(linked)
  return useMemo(() => new Map(rows.map((row) => [row.task.id, row])), [rows])
}
