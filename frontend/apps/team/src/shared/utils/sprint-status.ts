import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import { deriveSprintStage, type SprintStage } from './derive-sprint-stage'

export interface SprintStatusInfo {
  label: string
  intent: BadgeIntent
}

type Health = NonNullable<Sprint['health']>

/**
 * The sprint's one-word state for the header badge. A running sprint
 * reads its health from the server, which weighs progress against the
 * days gone and whether the kickoff happened. Only on track is green.
 */
export function getSprintStatus(sprint: Sprint): SprintStatusInfo {
  const stage = deriveSprintStage(sprint)
  if (stage === 'running') return sprint.health ? STATUS_FOR_HEALTH[sprint.health] : RUNNING
  return STATUS_FOR_STAGE[stage]
}

const RUNNING: SprintStatusInfo = { label: 'In progress', intent: 'neutral' }

const STATUS_FOR_HEALTH: Record<Health, SprintStatusInfo> = {
  on_track: { label: 'On track', intent: 'success' },
  at_risk: { label: 'At risk', intent: 'warning' },
  off_track: { label: 'Off track', intent: 'danger' },
  not_started: { label: 'Not started', intent: 'primary' },
}

const STATUS_FOR_STAGE: Record<Exclude<SprintStage, 'running'>, SprintStatusInfo> = {
  finished: { label: 'Completed', intent: 'neutral' },
  archived: { label: 'Archived', intent: 'neutral' },
  overdue: { label: 'Wrap-up overdue', intent: 'warning' },
  planned: { label: 'Planned', intent: 'neutral' },
}

/** A sprint status's colour as a dot: green on track, amber at risk, red off track; none for a status that is not a
 *  judgement, such as planned or completed. */
export function sprintStatusDot(status: SprintStatusInfo): 'success' | 'warning' | 'danger' | null {
  return status.intent === 'success' || status.intent === 'warning' || status.intent === 'danger' ? status.intent : null
}
