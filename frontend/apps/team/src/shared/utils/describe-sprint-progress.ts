import pluralize from 'pluralize'
import type { Sprint } from '@blacksmith/api'
import { deriveSprintStage, hasSprintStarted } from './derive-sprint-stage'
import { deriveSprintTimeline } from './sprint-timeline'

export interface SprintProgressRead {
  /** Timing phrased for the state the sprint is actually in. */
  timing: string
  /** Percentage for the hairline rail; 0 before a sprint starts. */
  percent: number
  /** True once the sprint is running — before that, elapsed days are
   *  not a thing that has happened to anyone. */
  hasStarted: boolean
}

/**
 * What to say about where a sprint is in time.
 *
 * The day counter used to be derived from `start_date` alone, so a
 * sprint whose start date had arrived but which nobody had started
 * read "Day 1 of 15" beside a "Planned" badge. Both were true of
 * different things — the dates say it has begun, the state machine
 * says it has not — and the two contradicted each other on screen. To
 * an apprentice that reads as being behind on a sprint they have not
 * started.
 *
 * Timing is derived from status first, dates second.
 */
export function describeSprintProgress(sprint: Sprint): SprintProgressRead {
  const timeline = deriveSprintTimeline(sprint.start_date, sprint.end_date)
  const days = timeline.totalDays
  const stage = deriveSprintStage(sprint)
  const started = hasSprintStarted(stage)

  if (stage === 'finished') {
    return { timing: `Finished · ${pluralize('day', days, true)}`, percent: 100, hasStarted: true }
  }
  if (stage === 'archived') {
    return { timing: `Archived · ${pluralize('day', days, true)}`, percent: 0, hasStarted: false }
  }
  if (stage === 'planned') {
    // Never a day count — nothing has elapsed yet.
    return { timing: `Not started · ${pluralize('day', days, true)}`, percent: 0, hasStarted: false }
  }
  return {
    timing: `Day ${timeline.currentDay ?? 1} of ${days}`,
    percent: timeline.progressPct,
    hasStarted: started,
  }
}
