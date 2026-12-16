import { organizationsConnectorsListOptions, useApiQuery } from '@blacksmith/api'

/** A workspace's connectors, each with its tools and their settings. */
export function useWorkspaceConnectors(workspaceId: string) {
  return useApiQuery({
    ...organizationsConnectorsListOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId),
  })
}
