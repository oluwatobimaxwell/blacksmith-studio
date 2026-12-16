import { useQueryClient } from '@tanstack/react-query'
import { organizationsMachinesListOptions, useApiQuery, type Machine } from '@blacksmith/api'
import type { InfrastructureEvent } from '../../live/servers'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { withMachinesEvent } from './with-infrastructure'

/** The workspace's machines, with what each last said: read once, then kept current by the workspace's channel; a
 *  server new to the list reads it whole. */
export function useMachines(orgId: string) {
  const queryClient = useQueryClient()
  const options = organizationsMachinesListOptions({ path: { org_id: orgId } })
  const query = useApiQuery({ ...options, enabled: !!orgId })
  const readAgain = () => void query.refetch()
  useChannelEvent<InfrastructureEvent>(ChannelKind.Workspace, orgId, EventType.Infrastructure, {
    onMessage: (event) =>
      patchOrReadAgain<Machine[]>(queryClient, options.queryKey, (held) => withMachinesEvent(held, event), readAgain),
    onRejoin: readAgain,
  })
  return { machines: query.data ?? [], isLoading: query.isLoading }
}
