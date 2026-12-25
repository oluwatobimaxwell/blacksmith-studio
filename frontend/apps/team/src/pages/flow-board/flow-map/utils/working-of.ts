import { FlowActionRunStatusEnum, type FlowActionRun, type TaskStatusEnum } from '@blacksmith/api'
import type { FlowMapWorking } from '@/stores'
import { routeKey } from './route-key'

const UNDER_WAY: readonly FlowActionRunStatusEnum[] = [FlowActionRunStatusEnum.QUEUED, FlowActionRunStatusEnum.RUNNING]

/** What is running among the runs: the tickets and stages with an action queued or under way, and the moves they run
 *  for. */
export function workingOf(runs: readonly FlowActionRun[]): FlowMapWorking {
  const live = runs.filter((run) => UNDER_WAY.includes(run.status))
  return {
    tickets: new Set(live.map((run) => run.task_id)),
    stages: new Set<TaskStatusEnum>(live.map((run) => run.stage)),
    routes: new Set(live.map((run) => routeKey(run.from_status, run.to_status))),
  }
}
