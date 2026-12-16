import {
  deploymentsEnvironmentsPlacementsListOptions,
  deploymentsEnvironmentsPlacementsListQueryKey,
  deploymentsEnvironmentsPlacementsUpdateMutation,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'

/** Where each service of an environment that keeps data runs, read again each time one starts or ends a move. A
 *  Compose file that cannot be read is an answer, not a blip: no retries. */
export function useServicePlacements(projectId: string, environmentId: string) {
  const options = deploymentsEnvironmentsPlacementsListOptions({ path: { project_id: projectId, id: environmentId } })
  const query = useApiQuery({
    ...options,
    enabled: !!projectId && !!environmentId,
    retry: false,
  })
  useReadAgainOn(ChannelKind.Project, environmentId ? projectId : '', EventType.Placement, options.queryKey, {
    environment: environmentId,
  })
  return query
}

/** Move a service to another server, with its data. */
export function usePlaceService(projectId: string, environmentId: string) {
  return useApiMutation({
    ...deploymentsEnvironmentsPlacementsUpdateMutation(),
    invalidateKeys: [
      deploymentsEnvironmentsPlacementsListQueryKey({ path: { project_id: projectId, id: environmentId } }),
    ],
  })
}
