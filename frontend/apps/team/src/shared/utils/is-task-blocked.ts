import type { Task } from '@blacksmith/api'

/** Blocked: in the sprints' Blocked status, or on Flow marked blocked with a reason while it keeps its stage. */
export function isTaskBlocked(task: Pick<Task, 'status' | 'blocked_reason'>): boolean {
  return task.status === 'blocked' || task.blocked_reason !== ''
}
