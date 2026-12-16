import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import type { Deployment } from '@blacksmith/api'
import type { DeployEvent } from '../../live/deploys'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { useReadAgainOn } from '../use-read-again-on'
import { withLatestDeployment } from './with-deployment'

/** A list of a project's environments kept as it stands by the project's channel: a deploy's change patches the newest
 *  one in place, one that starts or ends reads the list again, and so does how what one serves runs changing. */
export function useLiveEnvironmentList<T extends { latest: Deployment | null }>(projectId: string, queryKey: QueryKey) {
  const queryClient = useQueryClient()
  const readAgain = () => void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false })
  useChannelEvent<DeployEvent>(ChannelKind.Project, projectId, EventType.Deploy, {
    onMessage: ({ deployment }) =>
      patchOrReadAgain<T[]>(queryClient, queryKey, (held) => withLatestDeployment(held, deployment), readAgain),
    onRejoin: readAgain,
  })
  useReadAgainOn(ChannelKind.Project, projectId, EventType.Environment, queryKey)
}
