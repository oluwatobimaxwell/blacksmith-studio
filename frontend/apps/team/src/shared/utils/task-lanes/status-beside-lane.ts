import type { Task } from '@blacksmith/api'
import { TASK_STATUS_META } from '@/shared/utils'
import { laneFromStatus } from './lane-from-status'

/** A task's status in words where it differs from the lane it sits in, as Walkthrough does under In review; none where
 *  the lane already says it. */
export function statusBesideLane(status: Task['status']): string | null {
  return laneFromStatus(status) !== status ? (TASK_STATUS_META[status]?.label ?? null) : null
}
