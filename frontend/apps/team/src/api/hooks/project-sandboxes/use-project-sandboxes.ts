import { tasksProjectsSandboxesListOptions, useApiQuery, type TasksProjectsSandboxesListData } from '@blacksmith/api'
import { useCurrentWorkspace } from '@blacksmith/common/hooks'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'

/** Which of the workspace's sandboxes to list: the project's, its other projects', or all of them. */
export type SandboxScope = NonNullable<NonNullable<TasksProjectsSandboxesListData['query']>['scope']>

/** The sandboxes up or coming up in `scope`, seen from the project, and how many of the workspace's machines are in
 *  use: read while `isOpen`, and again whenever the workspace's channel says one of them changed. */
export function useProjectSandboxes(projectId: string | undefined, scope: SandboxScope, isOpen: boolean) {
  const options = tasksProjectsSandboxesListOptions({ path: { project_id: projectId ?? '' }, query: { scope } })
  const { workspaceId = '' } = useCurrentWorkspace()
  useReadAgainOn(ChannelKind.Workspace, isOpen ? workspaceId : '', EventType.WorkspaceSandboxes, options.queryKey)
  return useApiQuery({ ...options, enabled: Boolean(projectId) && isOpen })
}
