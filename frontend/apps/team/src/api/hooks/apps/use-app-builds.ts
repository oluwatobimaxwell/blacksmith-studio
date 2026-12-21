import { organizationsAppsBuildsListOptions, organizationsAppsBuildsListQueryKey, useApiQuery } from '@blacksmith/api'
import { useReadAgainOnAppPublished } from './use-read-again-on-app-published'

/** The workspace's apps being built in Studio and not yet published, for its owners and admins: read again as one is
 *  published. */
export function useAppBuilds(workspaceId: string, enabled: boolean) {
  const options = { path: { org_id: workspaceId } }
  useReadAgainOnAppPublished(enabled ? workspaceId : '', organizationsAppsBuildsListQueryKey(options))
  return useApiQuery({
    ...organizationsAppsBuildsListOptions(options),
    enabled: Boolean(workspaceId) && enabled,
  })
}
