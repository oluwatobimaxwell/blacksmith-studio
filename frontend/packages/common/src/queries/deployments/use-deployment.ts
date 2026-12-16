import { useQueryClient } from '@tanstack/react-query'
import {
  deploymentsDeploymentsRetrieve,
  deploymentsDeploymentsRetrieveQueryKey,
  type DeploymentDetail,
} from '@blacksmith/api'
import type { DeployEvent, DeployLogEvent } from '../../live/deploys'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { appendedLog } from './appended-log'
import { mergeDeploymentLog } from './merge-deployment-log'
import { useCursorQuery } from './use-cursor-query'

/** One deploy with its log, read once, then kept as it stands by what the project's channel says of it, and its build
 *  log by each part its own channel adds; a part past what is held reads the gap, from the cursor held. */
export function useDeployment(projectId: string, deploymentId: string | undefined) {
  const queryClient = useQueryClient()
  const path = { project_id: projectId, deployment_id: deploymentId ?? '' }
  const queryKey = deploymentsDeploymentsRetrieveQueryKey({ path })
  const query = useCursorQuery<DeploymentDetail>({
    queryKey,
    read: async (after, signal) =>
      (await deploymentsDeploymentsRetrieve({ path, query: { after }, signal, throwOnError: true })).data,
    cursorOf: (held) => held.log_cursor,
    merge: mergeDeploymentLog,
    enabled: !!projectId && !!deploymentId,
  })
  const readAgain = () => void query.refetch()
  useChannelEvent<DeployEvent>(ChannelKind.Project, deploymentId ? projectId : '', EventType.Deploy, {
    onMessage: ({ deployment }) => {
      if (deployment.id === deploymentId)
        patchOrReadAgain<DeploymentDetail>(queryClient, queryKey, (held) => ({ ...held, ...deployment }), readAgain)
    },
    onRejoin: readAgain,
  })
  useChannelEvent<DeployLogEvent>(ChannelKind.Deploy, deploymentId ?? '', EventType.DeployLog, {
    onMessage: (event) =>
      patchOrReadAgain<DeploymentDetail>(queryClient, queryKey, (held) => appendedLog(held, event), readAgain),
    onRejoin: readAgain,
  })
  return query
}
