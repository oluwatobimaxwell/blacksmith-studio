import { useQueryClient } from '@tanstack/react-query'
import {
  organizationsMachinesDiskCleanCreateMutation,
  organizationsMachinesDiskRetrieveOptions,
  organizationsMachinesDiskSurveyCreateMutation,
  useApiMutation,
  useApiQuery,
  type MachineDisk,
  type MachineDiskCleanRequest,
} from '@blacksmith/api'
import type { MachineDiskEvent } from '../../live/servers'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'

interface Handlers {
  onError: (error: Error) => void
  onSuccess?: () => void
}

/** A server's disk: its latest survey, what its runner is doing about it, and its last cleanup; kept current from the
 *  workspace's channel, each change written in as it arrives. Surveying it and freeing what was chosen answer with
 *  the record as it now stands, written in the same way. */
export function useMachineDisk(orgId: string, machineId: string) {
  const queryClient = useQueryClient()
  const path = { org_id: orgId, machine_id: machineId }
  const options = organizationsMachinesDiskRetrieveOptions({ path })
  const query = useApiQuery({ ...options, enabled: !!orgId && !!machineId })
  const put = (disk: MachineDisk) => queryClient.setQueryData(options.queryKey, disk)
  useChannelEvent<MachineDiskEvent>(ChannelKind.Workspace, machineId ? orgId : '', EventType.MachineDisk, {
    onMessage: (event) => put(event.disk),
    onRejoin: () => void query.refetch(),
    where: { machine: machineId },
  })
  const surveying = useApiMutation({ ...organizationsMachinesDiskSurveyCreateMutation(), onSuccess: put })
  const cleaning = useApiMutation({ ...organizationsMachinesDiskCleanCreateMutation(), onSuccess: put })
  return {
    disk: query.data ?? null,
    isLoading: query.isLoading,
    isAsking: surveying.isPending || cleaning.isPending,
    survey: (handlers: Handlers) => surveying.mutate({ path }, handlers),
    clean: (body: MachineDiskCleanRequest, handlers: Handlers) => cleaning.mutate({ path, body }, handlers),
  }
}
