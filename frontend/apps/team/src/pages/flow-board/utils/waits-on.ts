import type { FlowBoard, FlowWaitReasonEnum, Task } from '@blacksmith/api'

export interface WaitOnYou {
  task: Task
  reason: FlowWaitReasonEnum
  since: string
}

/** The board's tickets waiting on this person, oldest first, as the server ordered them. */
export function waitsOn(board: FlowBoard, tasks: readonly Task[], userId: number | null): WaitOnYou[] {
  if (userId === null) return []
  const byId = new Map(tasks.map((task) => [task.id, task]))
  return board.waiting_on.flatMap((wait) => {
    const task = byId.get(wait.task_id)
    return wait.user_id === userId && task ? [{ task, reason: wait.reason, since: wait.since }] : []
  })
}
