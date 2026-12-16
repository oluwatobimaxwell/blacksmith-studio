import { useActiveSprint } from '@blacksmith/common/project-home'
import { useProjectDashboardStats } from '@/api/hooks/projects'
import { useCurrentProject, useDateRange } from '@/shared/hooks'
import { previousWindow } from '@blacksmith/common'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { deliveryFigures, deliverySummary, productionDeploys } from '../utils'

/**
 * The Delivery section: the project's figures for the window picked, each against the window of the same length before
 * it, and the series its charts draw. The window runs from the last week to the whole project, or the sprint running
 * now when there is one. Production's deploys are measured over the same window.
 */
export function useDelivery() {
  const { projectId, project } = useCurrentProject()
  const active = useActiveSprint(projectId ?? '')
  const range = useDateRange({
    presets: ['7d', '30d', '90d', 'this-sprint', 'all-time', 'custom'],
    anchors: { sprintStart: active.sprint?.start_date ?? null, allTimeStart: project?.created_at ?? null },
  })
  const current = useProjectDashboardStats(projectId, {
    dateFrom: range.dateFrom,
    dateTo: range.dateTo,
    followDeploys: true,
  })
  const previous = useProjectDashboardStats(projectId, {
    ...previousWindow(range.dateFrom, range.dateTo),
    followDeploys: true,
  })
  const p = useBuildPath()
  return {
    range,
    dashboard: current.data,
    figures: current.data ? deliveryFigures(current.data, previous.data) : [],
    summary: current.data ? deliverySummary(current.data, previous.data) : null,
    production: current.data ? productionDeploys(current.data, previous.data) : null,
    infrastructuresHref: p.build(Path.ProjectInfrastructures),
    errorMessage: current.errorMessage ?? null,
  }
}
