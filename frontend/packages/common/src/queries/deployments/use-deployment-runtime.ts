import { useQueryClient } from '@tanstack/react-query'
import {
  deploymentsDeploymentsRuntimeRetrieve,
  deploymentsDeploymentsRuntimeRetrieveQueryKey,
  type DeploymentRuntime,
} from '@blacksmith/api'
import type { RuntimeEvent, RuntimeLogEvent } from '../../live/deploys'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { appendedRuntime } from './appended-runtime'
import { mergeRuntime } from './merge-runtime'
import { useCursorQuery } from './use-cursor-query'

/** The deploy being served as it runs: its containers and its logs, read once, then kept current by its channel while
 *  `isEnabled`, which is what keeps its server following the logs. Lines past a gap read the gap, from the cursor held. */
export function useDeploymentRuntime(projectId: string, deploymentId: string | undefined, isEnabled: boolean) {
  const queryClient = useQueryClient()
  const path = { project_id: projectId, deployment_id: deploymentId ?? '' }
  const queryKey = deploymentsDeploymentsRuntimeRetrieveQueryKey({ path })
  const enabled = isEnabled && !!projectId && !!deploymentId
  const query = useCursorQuery<DeploymentRuntime>({
    queryKey,
    read: async (after, signal) =>
      (await deploymentsDeploymentsRuntimeRetrieve({ path, query: { after }, signal, throwOnError: true })).data,
    cursorOf: (held) => held.cursor,
    merge: mergeRuntime,
    enabled,
  })
  const readAgain = () => void query.refetch()
  const channel = enabled ? (deploymentId ?? '') : ''
  useChannelEvent<RuntimeEvent>(ChannelKind.Runtime, channel, EventType.Runtime, {
    onMessage: ({ action: _, ...ran }) =>
      patchOrReadAgain<DeploymentRuntime>(queryClient, queryKey, (held) => ({ ...held, ...ran }), readAgain),
    onRejoin: readAgain,
  })
  useChannelEvent<RuntimeLogEvent>(ChannelKind.Runtime, channel, EventType.RuntimeLog, {
    onMessage: (event) =>
      patchOrReadAgain<DeploymentRuntime>(queryClient, queryKey, (held) => appendedRuntime(held, event), readAgain),
  })
  return query
}
