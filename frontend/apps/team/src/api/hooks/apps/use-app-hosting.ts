import { organizationsAppsHostingRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** Whether this server runs outside apps, and if not, why. */
export function useAppHosting(workspaceId: string) {
  return useApiQuery({
    ...organizationsAppsHostingRetrieveOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId),
  })
}
