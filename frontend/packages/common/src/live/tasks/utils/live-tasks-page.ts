import type { PaginatedTaskList, Task } from '@blacksmith/api'
import type { TicketLiveEvent } from '../types'

type SprintTickets = Extract<TicketLiveEvent, { action: 'tasks' }>

export interface TaskListFilter {
  status?: string
  assigneeUserId?: string
}

/** Until a viewer's own rows say otherwise, a ticket nobody loaded cannot
 *  be deleted, and is taken to have a review: the server refuses one the
 *  plan leaves out, so the cautious guess is the one that hides nothing. */
const DENIED: Task['capabilities'] = {
  can_delete: { state: false, reason: '' },
  can_request_review: { state: true, reason: '' },
}

/**
 * One list of a sprint's tickets from its latest set, filtered as the list
 * endpoint filters: by status, or to the board's statuses when none was
 * asked for, and by assignee. Each row keeps this viewer's capabilities,
 * which are the project's and the same on every ticket.
 */
export function liveTasksPage(
  sent: SprintTickets | undefined,
  filter: TaskListFilter,
  db: PaginatedTaskList | undefined,
): PaginatedTaskList | undefined {
  if (!sent || !db) return db
  const capabilities = db.results[0]?.capabilities ?? DENIED
  const results = sent.tasks
    .filter((task) => (filter.status ? task.status === filter.status : sent.board_statuses.includes(task.status)))
    .filter((task) => !filter.assigneeUserId || String(task.assignee_user) === filter.assigneeUserId)
    .map((task) => ({ ...task, capabilities }))
  return { ...db, count: results.length, results }
}
