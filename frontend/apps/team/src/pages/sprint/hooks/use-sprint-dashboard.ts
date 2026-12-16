import { useMemo } from 'react'
import type { Sprint } from '@blacksmith/api'
import { needsAttention, sprintBurnup, statusBreakdown } from '@/shared/utils'
import { sprintWorkload } from '../utils'
import { useSprintBoardData } from './use-sprint-board-data'

/** What the sprint's overview draws, read off its live tasks: the burn-up, where the work stands, what needs someone
 *  today, and who is carrying it. */
export function useSprintDashboard(sprint: Sprint) {
  const { tasks, isLoading } = useSprintBoardData({ sprintId: sprint.id })
  return useMemo(
    () => ({
      isLoading,
      burnup: sprintBurnup(tasks, sprint.start_date, sprint.end_date),
      stages: statusBreakdown(sprint.task_counts),
      attention: needsAttention(tasks),
      workload: sprintWorkload(tasks),
    }),
    [tasks, isLoading, sprint.start_date, sprint.end_date, sprint.task_counts],
  )
}
