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

/** The routes always drawn: the path along its row, and the ways tickets usually go back under it, a spec to Plan,
 *  a review's findings and a failed test case to Build, and a shipped ticket raised to Maintain and fixed in Build. */
export const FLOW_ROUTES: readonly FlowRoute[] = [
  route('backlog', 'plan', 'out-right', 'in-left'),
  route('plan', 'specs', 'out-right', 'in-left'),
  route('specs', 'build', 'out-right', 'in-left'),
  route('build', 'review', 'out-right', 'in-left'),
  route('review', 'test', 'out-right', 'in-left'),
  route('test', 'deploy', 'out-right', 'in-left'),
  route('deploy', 'done', 'out-right', 'in-left'),
  route('specs', 'plan', 'out-bottom', 'in-bottom'),
  route('review', 'build', 'out-bottom', 'in-bottom'),
  route('test', 'build', 'out-bottom', 'in-bottom'),
  route('done', 'maintain', 'out-bottom', 'in-right'),
  route('maintain', 'build', 'out-left', 'in-bottom'),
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
