import type { Sprint } from '@blacksmith/api'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { deriveSprintStage } from './derive-sprint-stage'
import { runningSprintRow } from './running-sprint-row'

/** How a sprint stands, in colour, for the one that has started and is not over; none for any other. */
export function sprintHint(sprint: Sprint): InnerSidebarHint | undefined {
  const stage = deriveSprintStage(sprint)
  return stage === 'running' || stage === 'overdue' ? runningSprintRow(sprint).hint : undefined
}
