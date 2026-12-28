import type { TaskStatusEnum } from '@blacksmith/api'
import type { FlowMapEdge } from './flow-map-types'
import { DRAWN_ROUTES, offPathRoute, type FlowRoute } from './flow-routes'
import { routeEnds } from './route-key'

/** The edges between the board's stages: every route always drawn, and any other a ticket is travelling down, each
 *  running while an action runs for its move. */
export function flowEdges(
  stages: ReadonlySet<TaskStatusEnum>,
  workingRoutes: ReadonlySet<string>,
  movingRoutes: readonly string[],
): FlowMapEdge[] {
  const routes = new Map<string, FlowRoute>(DRAWN_ROUTES)
  for (const key of movingRoutes) if (!routes.has(key)) routes.set(key, offPathRoute(...routeEnds(key)))
  return [...routes.entries()]
    .filter(([, route]) => stages.has(route.from) && stages.has(route.to))
    .map(([key, route]) => ({
      id: key,
      type: 'flow',
      source: route.from,
      target: route.to,
      sourceHandle: route.sourceHandle,
      targetHandle: route.targetHandle,
      animated: workingRoutes.has(key),
    }))
}
