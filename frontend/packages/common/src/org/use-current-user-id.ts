import { authMeRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * The signed-in user's id, or null while the `me` query is loading.
 * Used to mark the current user with "(you)" on the member and manager
 * rows. The query is shared (react-query dedupes by key), so calling
 * this from a list is a single request.
 */
export function useCurrentUserId(): number | null {
  const { data } = useApiQuery({ ...authMeRetrieveOptions() })
  return data?.id ?? null
}
