import type { Actor, Task } from '@blacksmith/api'

/** Who is on a task, owner first, then whoever is writing it: the order their faces draw in, the owner being who a
 *  reader scans for. */
export function taskActors(task: Task): Actor[] {
  return [task.assignee, task.teammate].filter((actor): actor is Actor => !!actor)
}
