import { TASK_STATUS_META, taskLockWords } from '../utils'
import { runStateCopy } from './run-status'
import type { TaskRunRow } from './use-task-runs'

/** What a task is up to, in a few words: the teammate and what their run
 *  is doing while one is on it, why it is locked, or else the task's status. */
export function taskSaid({ task, run, teammate }: TaskRunRow): string {
  if (!run) return task.is_locked ? taskLockWords(task).short : TASK_STATUS_META[task.status].label
  const who = teammate?.name.split(' ')[0] ?? 'A teammate'
  return `${who}: ${runStateCopy(run).label}`
}
