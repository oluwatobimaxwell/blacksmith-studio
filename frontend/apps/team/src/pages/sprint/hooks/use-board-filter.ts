import type { Task } from '@blacksmith/api'

/**
 * Status filter pills on the sprint board: All / Needs review /
 * Blocked. The active value lives in the URL (`?filter=`) — see the
 * board's `useStateParams`. Filtering by person is a separate,
 * orthogonal control (the assignee dropdown), so there's no "Yours"
 * pill — pick yourself in the assignee menu instead.
 *
 * `BoardFilter` still carries `yours` for `filterTasks`' internal use;
 * it's just never offered as a pill.
 */
export type BoardFilter = 'all' | 'yours' | 'review' | 'blocked'

export const BOARD_FILTERS: { value: BoardFilter; label: string }[] = [
  { value: 'all', label: 'All tasks' },
  { value: 'review', label: 'Needs review' },
  { value: 'blocked', label: 'Blocked' },
]

/** Coerce a raw URL value into a valid `BoardFilter`, defaulting to
 *  `all` for anything unrecognised. */
export function normalizeBoardFilter(raw: string | undefined): BoardFilter {
  return BOARD_FILTERS.some((f) => f.value === raw) ? (raw as BoardFilter) : 'all'
}

/**
 * Flat-list version of the board filter, shared by views that render
 * the task set without lane grouping (e.g. the table view).
 */
export function filterTasks(tasks: Task[], filter: BoardFilter, currentUserId: number | null): Task[] {
  if (filter === 'all') return tasks
  if (filter === 'yours') {
    return tasks.filter((t) => t.assignee_user === currentUserId)
  }
  if (filter === 'review') {
    return tasks.filter((t) => t.status === 'in_review')
  }
  return tasks.filter((t) => t.status === 'blocked')
}

export type BoardFilterCounts = Record<BoardFilter, number>

export function getBoardFilterCounts(tasks: Task[], currentUserId: number | null): BoardFilterCounts {
  return BOARD_FILTERS.reduce((acc, f) => {
    acc[f.value] = filterTasks(tasks, f.value, currentUserId).length
    return acc
  }, {} as BoardFilterCounts)
}
