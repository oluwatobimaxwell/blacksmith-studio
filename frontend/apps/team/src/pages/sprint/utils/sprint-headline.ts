import pluralize from 'pluralize'
import type { Sprint } from '@blacksmith/api'
import { deriveSprintStage, deriveSprintTimeline, sprintProgress } from '@/shared/utils'
import { daysLeft } from './sprint-days'

/** Where the sprint stands, in one line for the head of its page: its tasks done against its days left while it runs,
 *  what it plans before it starts, and what it finished once it is over. */
export function sprintHeadline(sprint: Sprint, now: Date = new Date()): string {
  const { done, inScope } = sprintProgress(sprint.task_counts)
  const timeline = deriveSprintTimeline(sprint.start_date, sprint.end_date, now)
  const tasks = pluralize('task', inScope, true)
  switch (deriveSprintStage(sprint)) {
    case 'planned':
      return `${tasks} planned over ${pluralize('day', timeline.totalDays, true)}`
    case 'overdue':
      return `${done} of ${tasks} done, past its end date`
    case 'running': {
      const left = daysLeft(timeline)
      return `${done} of ${tasks} done, ${left > 0 ? `${pluralize('day', left, true)} to go` : 'and it ends today'}`
    }
    default:
      return `${done} of ${tasks} done`
  }
}
