import type { Task } from '@blacksmith/api'
import type { BoardLaneId } from './board-lanes'

/**
 * Which column a ticket renders in.
 *
 * Mostly the status is the lane, and two statuses deliberately are
 * not. `blocked` renders inside In progress, and `walkthrough` renders
 * inside In review — both are short-lived states that would cost the
 * board a whole column to say something a chip on the card says just
 * as well.
 *
 * Everything on `BOARD_STATUSES` must come back with a lane. A status
 * that maps to no column is not hidden, it is *lost*: the list
 * endpoint returns it, the set-aside drawer does not show it, and the
 * card exists on no surface a reader can reach. The task model carries
 * the same warning for the same reason.
 */
export function laneFromStatus(status: Task['status']): BoardLaneId {
  if (status === 'walkthrough') return 'in_review'
  return status as BoardLaneId
}
