import type { Sprint } from '@blacksmith/api'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'
import { describeSprintProgress } from './describe-sprint-progress'
import { getSprintStatus, sprintStatusDot } from './sprint-status'
import { sprintProgress } from '@blacksmith/common'

/** A running sprint as a sidebar row says it, wherever that row is: its day and how much is done in a line under its
 *  name, "Day 9 of 15 · 14 of 16 done", and its status in colour at the end. */
export function runningSprintRow(sprint: Sprint): { line: string; hint: InnerSidebarHint } {
  const { done, inScope } = sprintProgress(sprint.task_counts)
  const status = getSprintStatus(sprint)
  return {
    line: `${describeSprintProgress(sprint).timing} · ${done} of ${inScope} done`,
    hint: { dot: sprintStatusDot(status), label: status.label },
  }
}
