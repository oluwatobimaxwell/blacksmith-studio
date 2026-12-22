import pluralize from 'pluralize'
import type { Sprint } from '@blacksmith/api'
import { sprintProgress } from '@blacksmith/common'
import { describeSprintTiming, formatSprintDates } from '@blacksmith/common/sprints-screen'
import { deriveSprintStage } from './derive-sprint-stage'

/** How far along a sprint is: what it holds before it starts, then what is done and what is stuck. */
function progressParts(sprint: Sprint): string[] {
  const { done, inScope } = sprintProgress(sprint.task_counts)
  if (sprint.status === 'planned') return [pluralize('task', inScope, true)]
  const blocked = sprint.status === 'active' ? sprint.task_counts.blocked : 0
  return [`${done} of ${inScope} done`, ...(blocked ? [`${blocked} blocked`] : [])]
}

/** A sprint in one grey line, under its name wherever it is listed or open: "Sprint 7 · Nov 27 – Dec 11 · 3 days
 *  left · 6 of 16 done · 1 blocked". An overdue sprint says so in its hint instead of its timing. */
export function sprintLine(sprint: Sprint): string {
  return [
    `Sprint ${sprint.number}`,
    formatSprintDates(sprint.start_date, sprint.end_date),
    deriveSprintStage(sprint) === 'overdue' ? null : describeSprintTiming(sprint),
    ...progressParts(sprint),
  ]
    .filter(Boolean)
    .join(' · ')
}
