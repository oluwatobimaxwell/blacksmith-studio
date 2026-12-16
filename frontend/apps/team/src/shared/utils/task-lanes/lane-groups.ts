import type { Task } from '@blacksmith/api'
import { BOARD_LANES, type BoardLane } from './board-lanes'
import { laneFromStatus } from './lane-from-status'

/** One heading of a task list: a lane of the board and its tasks, in the order they were given. */
export interface LaneGroup {
  lane: BoardLane
  tasks: Task[]
}

/** A task list's headings: the board's lanes in the order work moves, each with the tasks in it, an empty lane left
 *  out. */
export function laneGroups(tasks: readonly Task[]): LaneGroup[] {
  return BOARD_LANES.map((lane) => ({
    lane,
    tasks: tasks.filter((task) => laneFromStatus(task.status) === lane.id),
  })).filter((group) => group.tasks.length > 0)
}
