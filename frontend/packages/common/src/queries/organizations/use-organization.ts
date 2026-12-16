import { organizationsRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** Fetches a single organisation by id — used by org-scoped surfaces
 *  that need the display name or kind. */
export function useOrganization(orgId: string | undefined) {
  return useApiQuery({
    ...organizationsRetrieveOptions({ path: { org_id: orgId ?? '' } }),
    enabled: Boolean(orgId),
  })
}
