import type { FlowQueued } from '@blacksmith/api'

/** Whether the signed-in person may stop a ticket waiting: whoever asked for the move, or somebody who manages the
 *  project's sprints. The server decides (`StageQueue.cancel`); this only keeps the action off for everyone else. */
export function canStopWaiting(queued: FlowQueued, userId: number | null, canManageSprints: boolean): boolean {
  return canManageSprints || (userId !== null && queued.asked_by_id === userId)
}
