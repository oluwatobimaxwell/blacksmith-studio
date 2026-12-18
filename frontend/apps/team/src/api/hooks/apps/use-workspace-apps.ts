import { organizationsAppsListOptions, useApiQuery } from '@blacksmith/api'

/** The apps installed in a workspace: the built-ins, and any it added. */
export function useWorkspaceApps(workspaceId: string) {
  return useApiQuery({
    ...organizationsAppsListOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId),
  })
}
