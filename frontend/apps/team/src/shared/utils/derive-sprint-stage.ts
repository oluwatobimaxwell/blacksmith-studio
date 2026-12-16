import type { Sprint } from '@blacksmith/api'

/**
 * Where a sprint is in its lifecycle — the one answer everything else
 * on the page derives from.
 *
 * `status` and `is_overdue` were read independently by the status
 * label, the timing line, and the progress rail. Each was correct on
 * its own, and they still managed to contradict each other on screen:
 * the day counter came off the dates while the badge came off the
 * state machine, so a sprint nobody had started read "Day 1 of 15 ·
 * Planned". Deriving once removes the class of bug rather than the
 * instance.
 *
 * Deliberately pure over the sprint row. `useSprintNextAction` answers
 * a different question — *which call to action wins* — and needs
 * meeting data and routing to do it. Kept separate so this stays
 * cheap enough to call anywhere, and testable without a provider.
 */
export type SprintStage = 'planned' | 'running' | 'overdue' | 'finished' | 'archived'

export function deriveSprintStage(sprint: Sprint): SprintStage {
  if (sprint.status === 'completed') return 'finished'
  if (sprint.status === 'archived') return 'archived'
  if (sprint.status !== 'active') return 'planned'
  return sprint.is_overdue ? 'overdue' : 'running'
}

/** True once work has actually begun. Elapsed days, a progress rail
 *  and "in flight" counts are all meaningless before this. */
export function hasSprintStarted(stage: SprintStage): boolean {
  return stage === 'running' || stage === 'overdue' || stage === 'finished'
}
