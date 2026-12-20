import { useOrgCapabilities } from '@blacksmith/common/queries/organizations'

/** Whether the person may make and build the workspace's apps: its owners and admins. */
export function useCanBuildApps(workspaceId: string) {
  return useOrgCapabilities(workspaceId).can('can_manage_apps')
}
