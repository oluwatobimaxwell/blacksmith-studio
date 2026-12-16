import type { Task } from '@blacksmith/api'

/** A task still to be worked on: neither done nor cancelled. */
export function isOpenTask(task: Pick<Task, 'status'>): boolean {
  return task.status !== 'done' && task.status !== 'cancelled'
}
