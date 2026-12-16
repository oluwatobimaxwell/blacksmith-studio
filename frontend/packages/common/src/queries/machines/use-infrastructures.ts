import { useQueryClient } from '@tanstack/react-query'
import { organizationsInfrastructuresListOptions, useApiQuery, type Infrastructure } from '@blacksmith/api'
import type { InfrastructureEvent } from '../../live/servers'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { withInfrastructureEvent } from './with-infrastructure'

/** The workspace's infrastructures, each with its servers and what each last said: read once, then kept as each
 *  stands by the workspace's channel; one new to the list reads it whole. */
export function useInfrastructures(orgId: string) {
  const queryClient = useQueryClient()
  const options = organizationsInfrastructuresListOptions({ path: { org_id: orgId } })
  const query = useApiQuery({ ...options, enabled: !!orgId })
  const readAgain = () => void query.refetch()
  useChannelEvent<InfrastructureEvent>(ChannelKind.Workspace, orgId, EventType.Infrastructure, {
    onMessage: (event) =>
      patchOrReadAgain<Infrastructure[]>(
        queryClient,
        options.queryKey,
        (held) => withInfrastructureEvent(held, event),
        readAgain,
      ),
    onRejoin: readAgain,
  })
  return { infrastructures: query.data ?? [], isLoading: query.isLoading }
}
