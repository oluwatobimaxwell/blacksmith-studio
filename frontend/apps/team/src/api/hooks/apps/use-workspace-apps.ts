import { organizationsAppsListOptions, organizationsAppsListQueryKey, useApiQuery } from '@blacksmith/api'
import { useReadAgainOnAppPublished } from './use-read-again-on-app-published'

/** The apps installed in a workspace: the built-ins, and any it added; read again as one built in Studio is published. */
export function useWorkspaceApps(workspaceId: string) {
  const options = { path: { org_id: workspaceId } }
  useReadAgainOnAppPublished(workspaceId, organizationsAppsListQueryKey(options))
  return useApiQuery({
    ...organizationsAppsListOptions(options),
    enabled: Boolean(workspaceId),
  })
}
