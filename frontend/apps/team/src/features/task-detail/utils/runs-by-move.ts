import type { FlowActionRun, TaskActivityEvent } from '@blacksmith/api'

/** A run is queued by its move, in the same write: allow the clocks a few seconds either way. */
const SAME_MOVE_MS = 5000

interface StatusMove {
  from?: unknown
  to?: unknown
}

const isMoveTo = (event: TaskActivityEvent, run: FlowActionRun) => {
  const move = (event.payload ?? {}) as StatusMove
  return event.action === 'task_status_changed' && move.from === run.from_status && move.to === run.to_status
}

/** Each stage run under the move that started it: the latest move between the same two stages made before it. A run
 *  whose move is on another page of the activity is left out of this one. */
export function runsByMove(events: readonly TaskActivityEvent[], runs: readonly FlowActionRun[]) {
  const byMove = new Map<string, FlowActionRun[]>()
  for (const run of runs) {
    const ranAt = Date.parse(run.created_at) + SAME_MOVE_MS
    const move = events
      .filter((event) => isMoveTo(event, run) && Date.parse(event.created_at) <= ranAt)
      .reduce<TaskActivityEvent | null>(
        (latest, event) => (!latest || event.created_at > latest.created_at ? event : latest),
        null,
      )
    if (move) byMove.set(move.id, [...(byMove.get(move.id) ?? []), run])
  }
  return byMove
}
