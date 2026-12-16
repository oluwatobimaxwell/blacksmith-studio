import type { TaskRunsSource } from './task-runs-context'
import type { TaskRunRow } from './use-task-runs'

/** A task with the run a teammate has on it and that teammate, from where the runs come from; nobody's without one. */
export function taskRunRow(task: TaskRunRow['task'], source: TaskRunsSource | null): TaskRunRow {
  const run = source?.runs.onTask(task.id) ?? null
  const teammate = run ? (source?.teammates.find((agent) => agent.slug === run.agentSlug) ?? null) : null
  return { task, run, teammate }
}
