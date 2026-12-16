import { organizationsMembersProjectsListOptions, useApiQuery } from '@blacksmith/api'

/** The projects a member of the workspace is on, each with their membership on it. */
export function useMemberProjects(orgId: string | undefined, userId: number | null | undefined) {
  return useApiQuery({
    ...organizationsMembersProjectsListOptions({ path: { org_id: orgId ?? '', user_id: userId ?? 0 } }),
    enabled: Boolean(orgId && userId),
  })
}
