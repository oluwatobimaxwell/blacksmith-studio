import {
  organizationsMemberSummaryRetrieveOptions,
  parseApiError,
  useApiQuery,
  type MemberSummary,
} from '@blacksmith/api'

export interface OrgMemberSummary {
  summary: MemberSummary | undefined
  isLoading: boolean
  errorMessage: string | null
}

/**
 * The roster in numbers: how many members there are, how many worked
 * in the window, how many want somebody, and what they asked of an
 * agent — this window and the one before it.
 *
 * Aggregated by the database, so the figures are the organisation's
 * rather than the current page's, and a cohort of four thousand
 * costs what a cohort of four does.
 */
export function useMemberSummary(
  orgId: string | undefined,
  { days, enabled = true }: { days?: number; enabled?: boolean } = {},
): OrgMemberSummary {
  const query = useApiQuery({
    ...organizationsMemberSummaryRetrieveOptions({
      path: { org_id: orgId ?? '' },
      query: { days },
    }),
    enabled: Boolean(orgId) && enabled,
  })

  return {
    summary: query.data,
    isLoading: query.isLoading,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
