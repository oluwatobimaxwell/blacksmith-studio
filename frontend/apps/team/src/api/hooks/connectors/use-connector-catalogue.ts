import { organizationsConnectorsCatalogueListOptions, useApiQuery } from '@blacksmith/api'

/** The popular services a workspace can connect without knowing their server's address. Never changes while the
 *  page is open. */
export function useConnectorCatalogue(workspaceId: string) {
  return useApiQuery({
    ...organizationsConnectorsCatalogueListOptions({ path: { org_id: workspaceId } }),
    enabled: Boolean(workspaceId),
    staleTime: Infinity,
  })
}
