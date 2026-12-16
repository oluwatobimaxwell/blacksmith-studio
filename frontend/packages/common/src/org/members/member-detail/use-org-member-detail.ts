import { organizationsEnrollmentsListOptions, parseApiError, useApiQuery, type Enrollment } from '@blacksmith/api'

export interface UseOrgMemberDetailResult {
  member: Enrollment | null
  isLoading: boolean
  errorMessage: string | null
}

/**
 * Resolves one enrollment row from the members list cache. v0 reuses
 * the list query (already populated by the members surface) — when
 * an admin member endpoint lands in v1 we can swap in a retrieve
 * hook without changing callers.
 */
export function useOrgMemberDetail(orgId: string | undefined, memberId: string | undefined): UseOrgMemberDetailResult {
  const query = useApiQuery({
    ...organizationsEnrollmentsListOptions({
      path: { org_id: orgId ?? '' },
    }),
    enabled: Boolean(orgId),
  })
  const member = (query.data ?? []).find((m) => m.id === memberId) ?? null

  return {
    member,
    isLoading: query.isLoading,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
