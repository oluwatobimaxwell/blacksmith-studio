import { organizationsWorkOverviewRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** A workspace's work and infrastructure: the projects the reader may see, each with its running sprint, its
 *  environments and its open pull requests. */
export function useWorkOverview(orgId: string | undefined) {
  return useApiQuery({
    ...organizationsWorkOverviewRetrieveOptions({ path: { org_id: orgId ?? '' } }),
    enabled: !!orgId,
  })
}
