import { useMemo } from 'react'
import type { Agent, Task } from '@blacksmith/api'
import { useKeptById } from '../hooks/use-kept-by-id'
import type { ActiveRun } from '../queries/tasks'
import { taskRunRow } from './task-run-row'
import { useTaskRunsSource } from './task-runs-context'

export interface TaskRunRow {
  task: Omit<Task, 'capabilities'>
  /** A teammate's run on it, working or waiting on its owner. */
  run: ActiveRun | null
  teammate: Agent | null
}

/** Each task with the run a teammate has on it, from the same live set
 *  the working banner reads. */
export function useTaskRuns(tasks: readonly Omit<Task, 'capabilities'>[]): TaskRunRow[] {
  const source = useTaskRunsSource()
  // What the rows read, not the whole source: whatever else the app keeps
  // beside it changes without touching a single row.
  const runs = source?.runs
  const teammates = source?.teammates
  const rows = useMemo(
    () => tasks.map((task) => taskRunRow(task, runs && teammates ? { runs, teammates } : null)),
    [tasks, runs, teammates],
  )
  // A row whose task, run and teammate are the ones it had keeps its object.
  return useKeptById(rows, rowKey, sameRow) as TaskRunRow[]
}

const rowKey = (row: TaskRunRow) => row.task.id
const sameRow = (a: TaskRunRow, b: TaskRunRow) => a.task === b.task && a.run === b.run && a.teammate === b.teammate
