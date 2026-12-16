import type { SprintStatusEnum } from '@blacksmith/api'
import { taskSaid } from '../../../task-runs'
import { formatRelativeTime, taskLockWords } from '../../../utils'
import type { MyTaskListRow } from '../hooks/use-my-tasks-page'

const SPRINT_STATUS_WORD: Record<SprintStatusEnum, string> = {
  draft: 'draft',
  planned: 'upcoming',
  active: 'active',
  completed: 'completed',
  archived: 'archived',
}

/** A sprint as a reader is told it: its name, then which sprint it is,
 *  in words, so it never reads as the task's own status. */
export function sprintLine(sprint: MyTaskListRow['sprint']): string | null {
  if (!sprint) return null
  return `${sprint.name} (${SPRINT_STATUS_WORD[sprint.status]} sprint)`
}

/** What is happening to the task beyond its status, when something is: a
 *  teammate on it, the task it waits on, or when it was finished. Null
 *  otherwise, since the status is already on the row. */
export function activityLine(row: MyTaskListRow): string | null {
  if (row.run) return taskSaid(row)
  if (row.task.is_locked) return taskLockWords(row.task).short
  if (row.task.status === 'done' && row.task.completed_at) {
    return `Finished ${formatRelativeTime(row.task.completed_at)}`
  }
  return null
}
