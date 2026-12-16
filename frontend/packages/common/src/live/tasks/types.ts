import type { Task } from '@blacksmith/api'

/** The `data` of an `EventType.TaskLive` message on a project's channel, as
 *  this app reads it: a ticket, or a sprint's tickets, after one changed. */
export type TicketLiveEvent =
  /** The ticket, without what only one viewer may do. */
  | { action: 'task'; task_id: string; task: Omit<Task, 'capabilities'> }
  /** Every ticket on a sprint, after any of them changed, and the statuses a list shows unasked. */
  | {
      action: 'tasks'
      sprint_id: string
      at: string
      tasks: Omit<Task, 'capabilities'>[]
      board_statuses: Task['status'][]
    }

/** On your own channel: your open tickets on a project, the count and the first page. */
export type MyTasksLiveEvent = {
  action: 'mine'
  project_id: string
  count: number
  tasks: Omit<Task, 'capabilities'>[]
}
