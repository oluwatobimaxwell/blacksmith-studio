import { tasksWorkspacesSandboxesListOptions, useApiQuery } from '@blacksmith/api'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'

/** Every sandbox of the workspace's projects, and how many of its machines are in use out of how many it may have:
 *  read again whenever the workspace's channel says one of them changed. */
export function useWorkspaceSandboxes(workspaceId: string) {
  const options = tasksWorkspacesSandboxesListOptions({ path: { org_id: workspaceId } })
  useReadAgainOn(ChannelKind.Workspace, workspaceId, EventType.WorkspaceSandboxes, options.queryKey)
  return useApiQuery({ ...options, enabled: Boolean(workspaceId) })
}
