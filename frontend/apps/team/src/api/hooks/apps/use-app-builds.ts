import { organizationsAppsBuildsListOptions, useApiQuery } from '@blacksmith/api'

/** The workspace's apps being built in Studio and not yet published, for its owners and admins. */
export function useAppBuilds(workspaceId: string, enabled: boolean) {
  return useApiQuery({
    ...organizationsAppsBuildsListOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId) && enabled,
  })
}
