import type { Task } from '@blacksmith/api'

/** Whether the task is the viewer's own. */
export function isYours(task: Task, currentUserId: number | null): boolean {
  return task.assignee_user !== null && task.assignee_user === currentUserId
}
