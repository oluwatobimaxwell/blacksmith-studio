import type { FlowLifecycleEvent } from '@blacksmith/common/live'
import type { FlowMapMove } from '@/stores'
import { routeKey } from './route-key'

type FlowStep = Extract<FlowLifecycleEvent, { action: 'flow_step' }>

/** The move a ticket made as it entered its new stage. */
export function moveOf(step: FlowStep, key: string): FlowMapMove {
  return {
    key,
    route: routeKey(step.from_status, step.to_status),
    taskId: step.task_id,
    from: step.from_status,
    to: step.to_status,
  }
}
