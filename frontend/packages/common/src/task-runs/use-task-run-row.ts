import { useMemo } from 'react'
import { taskRunRow } from './task-run-row'
import { useTaskRunsSource } from './task-runs-context'
import type { TaskRunRow } from './use-task-runs'

/** One task with the run a teammate has on it, from the same live set the working banner reads; none while the task
 *  is still being read. */
export function useTaskRunRow(task: TaskRunRow['task']): TaskRunRow
export function useTaskRunRow(task: TaskRunRow['task'] | undefined): TaskRunRow | null
export function useTaskRunRow(task: TaskRunRow['task'] | undefined): TaskRunRow | null {
  const source = useTaskRunsSource()
  return useMemo(() => (task ? taskRunRow(task, source) : null), [task, source])
}
