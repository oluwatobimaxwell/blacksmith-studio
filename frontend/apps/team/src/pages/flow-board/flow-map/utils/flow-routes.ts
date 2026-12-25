import type { TaskStatusEnum } from '@blacksmith/api'
import { routeKey } from './route-key'
import { stageCell } from './stage-grid'

/** Which side of a stage an edge leaves or arrives on: the handles every stage node has. */
export type StageHandle = `${'in' | 'out'}-${'left' | 'right' | 'top' | 'bottom'}`

export interface FlowRoute {
  from: TaskStatusEnum
  to: TaskStatusEnum
  sourceHandle: StageHandle
  targetHandle: StageHandle
}

const route = (from: TaskStatusEnum, to: TaskStatusEnum, out: StageHandle, into: StageHandle): FlowRoute => ({
  from,
  to,
  sourceHandle: out,
  targetHandle: into,
})

/** The routes always drawn, as the path snakes down its rows: along each row, then down to the next, and the ways
 *  tickets usually go back, a spec to Plan over the top, a review's findings round the left to Build, and a shipped
 *  ticket raised to Maintain and fixed in Build. */
export const FLOW_ROUTES: readonly FlowRoute[] = [
  route('backlog', 'plan', 'out-right', 'in-left'),
  route('plan', 'specs', 'out-right', 'in-left'),
  route('specs', 'build', 'out-bottom', 'in-top'),
  route('build', 'test', 'out-bottom', 'in-top'),
  route('test', 'deploy', 'out-right', 'in-left'),
  route('deploy', 'done', 'out-right', 'in-left'),
  route('specs', 'plan', 'out-top', 'in-top'),
  route('test', 'build', 'out-left', 'in-left'),
  route('done', 'maintain', 'out-top', 'in-bottom'),
  route('maintain', 'build', 'out-left', 'in-right'),
]

/** The routes always drawn, by their key. */
export const DRAWN_ROUTES: ReadonlyMap<string, FlowRoute> = new Map(
  FLOW_ROUTES.map((each) => [routeKey(each.from, each.to), each]),
)

/** The way a move Flow does not usually draw goes, from where its stages sit: along the row out of the right side when
 *  it goes on, down or up from one row to another, and under the row when it goes back along it. Flow allows a move
 *  from any stage to any other. */
export function offPathRoute(from: TaskStatusEnum, to: TaskStatusEnum): FlowRoute {
  const start = stageCell(from)
  const end = stageCell(to)
  if (end.row > start.row) return route(from, to, 'out-bottom', 'in-top')
  if (end.row < start.row) return route(from, to, 'out-top', 'in-bottom')
  if (end.col > start.col) return route(from, to, 'out-right', 'in-left')
  return route(from, to, 'out-bottom', 'in-bottom')
}
