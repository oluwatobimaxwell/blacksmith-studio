import { keepPreviousData } from '@tanstack/react-query'
import { deploymentsTargetsMetricsRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { deployEnded, type DeployEvent } from '../../live/deploys'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'

/** How an environment delivered over a window, as the server works it out from every deploy in it; read again when
 *  one of the project's deploys ends. */
export function useTargetDeployMetrics(
  projectId: string,
  targetId: string,
  window: { dateFrom: string; dateTo: string },
) {
  const options = deploymentsTargetsMetricsRetrieveOptions({
    path: { project_id: projectId, target_id: targetId || 'none' },
    query: { date_from: window.dateFrom, date_to: window.dateTo },
  })
  useReadAgainOn<DeployEvent>(
    ChannelKind.Project,
    targetId ? projectId : '',
    EventType.Deploy,
    options.queryKey,
    undefined,
    deployEnded,
  )
  return useApiQuery({ ...options, enabled: !!projectId && !!targetId, placeholderData: keepPreviousData })
}
