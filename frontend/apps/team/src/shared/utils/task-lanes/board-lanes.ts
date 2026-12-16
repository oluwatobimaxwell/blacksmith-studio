/** A column of the board, and a heading of the task list: a status, or the status a short-lived one sits under. */
export type BoardLaneId = 'todo' | 'in_progress' | 'blocked' | 'in_review' | 'qa' | 'design_review' | 'done'

export interface BoardLane {
  id: BoardLaneId
  label: string
  isPulsing?: boolean
  /** A check only some projects run: its lane shows there, or while a ticket is in it. */
  check?: 'qa' | 'design_review'
}

/** Left to right in the order work moves: the checks after review, then Blocked, so the lanes a reader checks most
 *  are not the ones pushed off a laptop screen. */
export const BOARD_LANES: BoardLane[] = [
  { id: 'todo', label: 'To do' },
  { id: 'in_progress', label: 'In progress', isPulsing: true },
  { id: 'in_review', label: 'In review' },
  { id: 'qa', label: 'QA', check: 'qa' },
  { id: 'design_review', label: 'Design review', check: 'design_review' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'done', label: 'Done' },
]

export const BOARD_LANE_IDS: BoardLaneId[] = BOARD_LANES.map((lane) => lane.id)

/** The lanes this board shows: every lane, less a check the project does not run and no ticket sits in. */
export function visibleBoardLanes(
  runs: Record<NonNullable<BoardLane['check']>, boolean>,
  lanes: Record<BoardLaneId, readonly unknown[]>,
): BoardLane[] {
  return BOARD_LANES.filter((lane) => !lane.check || runs[lane.check] || lanes[lane.id].length > 0)
}
