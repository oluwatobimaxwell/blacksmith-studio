import { authMeRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Fetches the current Django `User` row — email, first/last name,
 * workspace memberships, apprentice enrollments, is_staff, (for
 * platform admins) their role + capability flags, and the account-
 * wide `summary` rollup (level and shipping stats). Shared across
 * every consuming app so the identity call is one endpoint, not one
 * per app.
 */
export function useMe() {
  return useApiQuery({
    ...authMeRetrieveOptions(),
    retry: false,
  })
}
