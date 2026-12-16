import { keepPreviousData } from '@tanstack/react-query'
import { projectsDashboardRetrieveOptions, useApiQuery, type ProjectDashboard } from '@blacksmith/api'
import { deployEnded, type DeployEvent } from '../../live/deploys'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'

export interface ProjectDashboardParams {
  /** Inclusive ISO 'YYYY-MM-DD' bounds. */
  dateFrom: string
  dateTo: string
  /** Read again as each of the project's deploys ends, for a page that shows production's deploy figures. */
  followDeploys?: boolean
}

/** The project home's figures and series for one window. The prior
 *  window stays on screen while the next loads, so changing the
 *  filter never flashes the page to a skeleton. */
export function useProjectDashboardStats(projectId: string | undefined, params: ProjectDashboardParams) {
  const options = projectsDashboardRetrieveOptions({
    path: { id: projectId ?? '' },
    query: { date_from: params.dateFrom, date_to: params.dateTo },
  })
  useReadAgainOn<DeployEvent>(
    ChannelKind.Project,
    params.followDeploys ? (projectId ?? '') : '',
    EventType.Deploy,
    options.queryKey,
    undefined,
    deployEnded,
  )
  return useApiQuery({
    ...options,
    enabled: Boolean(projectId),
    placeholderData: keepPreviousData,
  })
}

export type { ProjectDashboard }
