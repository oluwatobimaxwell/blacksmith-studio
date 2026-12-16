import { keepPreviousData } from '@tanstack/react-query'
import { organizationsMembersWorkListOptions, useApiQuery } from '@blacksmith/api'
import type { MemberState } from './use-member-activity'

export interface MembersWorkArgs {
  state: MemberState
  search: string
  page: number
  pageSize: number
  days: number
}

/** A page of the workspace's members, worst first, each with the task they are on and what they finished and merged
 *  over the window. The last page stays up while the next one loads. */
export function useMembersWork(orgId: string | undefined, { state, search, page, pageSize, days }: MembersWorkArgs) {
  return useApiQuery({
    ...organizationsMembersWorkListOptions({
      path: { org_id: orgId ?? '' },
      query: { state, search: search || undefined, page, page_size: pageSize, days },
    }),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  })
}
