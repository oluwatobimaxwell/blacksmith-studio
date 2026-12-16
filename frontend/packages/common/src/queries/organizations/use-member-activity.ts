import { keepPreviousData } from '@tanstack/react-query'
import {
  organizationsMemberActivityListOptions,
  parseApiError,
  useApiQuery,
  type MemberActivity,
} from '@blacksmith/api'

/** Which slice of the roster to ask for. The endpoint counts the
 *  slice, so the number beside a filter is the number of rows behind
 *  it, not the number that happened to be fetched. */
export type MemberState = 'all' | 'attention' | 'working'

export interface MemberActivityPage {
  rows: MemberActivity[]
  /** Every member behind this slice, from the response — not the
   *  length of what came back. */
  total: number
  pageCount: number
  page: number
  isLoading: boolean
  /** True while a later page is in flight and the previous one is
   *  still on screen. */
  isPaging: boolean
  errorMessage: string | null
}

export interface MemberActivityArgs {
  days?: number
  state?: MemberState
  page?: number
  pageSize?: number
  enabled?: boolean
}

/**
 * A page of the organisation's members with what each has been doing.
 *
 * It used to be one unpaginated read of everybody, with the counts
 * worked out by filtering the array it returned. That is a request
 * that grows without limit and counts that are only right while the
 * whole roster fits in one response. The window, the slice and the
 * page are the server's business now; this hook asks for five rows
 * and is told how many there are.
 */
export function useMemberActivity(
  orgId: string | undefined,
  { days, state = 'all', page = 1, pageSize = 5, enabled = true }: MemberActivityArgs = {},
): MemberActivityPage {
  const query = useApiQuery({
    ...organizationsMemberActivityListOptions({
      path: { org_id: orgId ?? '' },
      query: { days, state, page, page_size: pageSize },
    }),
    enabled: Boolean(orgId) && enabled,
    // Turning a page keeps the rows that are there rather than
    // collapsing the panel to skeletons and back.
    placeholderData: keepPreviousData,
  })

  return {
    rows: query.data?.results ?? [],
    total: query.data?.count ?? 0,
    pageCount: query.data?.total_pages ?? 1,
    page: query.data?.page ?? page,
    isLoading: query.isLoading,
    isPaging: query.isPlaceholderData,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
