import type { TaskStatusEnum } from '@blacksmith/api'

/** A ticket's move from one stage to another, made while the flow is open. */
export interface FlowMapMove {
  /** Unique per move, so the same ticket moving twice draws twice. */
  key: string
  /** The route it travels down, from `routeKey`. */
  route: string
  taskId: string
  from: TaskStatusEnum
  to: TaskStatusEnum
}

/** What is running now: the tickets and stages with an action queued or under way, and the routes of the moves those
 *  actions are for. */
export interface FlowMapWorking {
  tickets: ReadonlySet<string>
  stages: ReadonlySet<TaskStatusEnum>
  routes: ReadonlySet<string>
}
