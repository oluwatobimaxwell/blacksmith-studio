import type { Actor, Task } from '@blacksmith/api'
import { oneAgentId } from '@/shared/utils/the-agent'

export interface WorkloadRow {
  actor: Actor
  /** Tasks on them that are not finished. */
  open: number
  done: number
  /** Those unfinished tasks themselves. */
  openTasks: Task[]
}

/**
 * Who is on what: every person on the sprint's tasks, and the agent once, as the owner or as the one writing it, with how
 * many of those are still open. Most open first, since that is who is carrying the sprint right now.
 */
export function sprintWorkload(tasks: Task[]): WorkloadRow[] {
  const rows = new Map<string, WorkloadRow>()
  for (const task of tasks) {
    if (task.status === 'cancelled') continue
    for (const actor of [task.assignee, task.teammate]) {
      if (!actor) continue
      const key = oneAgentId(actor.id)
      const row = rows.get(key) ?? { actor, open: 0, done: 0, openTasks: [] }
      if (task.status === 'done') row.done += 1
      else {
        row.open += 1
        row.openTasks.push(task)
      }
      rows.set(key, row)
    }
  }
  return [...rows.values()].sort((a, b) => b.open - a.open || b.done - a.done)
}
