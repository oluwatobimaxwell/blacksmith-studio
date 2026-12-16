import type { DistributionBar } from '@blacksmith/ui-kit'
import type { TaskStatusCount } from '@blacksmith/api'

/** Lanes that mean work is stuck or was put down, so a glance at the
 *  board can tell them from the ones that mean it is moving. */
const OFF_TRACK = new Set(['blocked', 'cancelled'])

/** The server's one lane this app's tickets never reach. */
const NOT_HERE = 'walkthrough'

/** The board, as bars: the lanes the server named, in its order. */
export function taskBars(rows: TaskStatusCount[]): DistributionBar[] {
  return rows
    .filter((row) => row.status !== NOT_HERE)
    .map((row) => ({
      id: row.status,
      label: row.label,
      value: row.tasks,
      tone: OFF_TRACK.has(row.status) ? 'warning' : 'accent',
    }))
}
