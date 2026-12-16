import { keepPreviousData } from '@tanstack/react-query'
import { organizationsWorkProjectsListOptions, useApiQuery } from '@blacksmith/api'

export interface WorkProjectsArgs {
  status: 'active' | 'archived'
  search: string
  page: number
  pageSize: number
}

/** A page of the workspace's projects as the reader may see them, each with its sprint, environments and open pull
 *  requests. The last page stays up while the next one loads. */
export function useWorkProjects(orgId: string | undefined, { status, search, page, pageSize }: WorkProjectsArgs) {
  return useApiQuery({
    ...organizationsWorkProjectsListOptions({
      path: { org_id: orgId ?? '' },
      query: { status, search: search || undefined, page, page_size: pageSize },
    }),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  })
}
