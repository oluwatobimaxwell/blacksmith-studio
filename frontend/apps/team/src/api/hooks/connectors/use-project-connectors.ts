import { projectsConnectorsListOptions, projectsConnectorsListQueryKey, useApiQuery } from '@blacksmith/api'
import { useCurrentWorkspace } from '@blacksmith/common/hooks'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'

/** The workspace's connectors as one project uses them, read again as one is turned on or off for the project, or
 *  added, changed, removed or signed in or out of in its workspace. */
export function useProjectConnectors(projectId: string) {
  const options = { path: { project_id: projectId } }
  const key = projectsConnectorsListQueryKey(options)
  const { workspaceId = '' } = useCurrentWorkspace()
  useReadAgainOn(ChannelKind.Project, projectId, EventType.Connector, key)
  useReadAgainOn(ChannelKind.Workspace, projectId ? workspaceId : '', EventType.WorkspaceConnector, key)
  return useApiQuery({ ...projectsConnectorsListOptions(options), enabled: Boolean(projectId) })
}
