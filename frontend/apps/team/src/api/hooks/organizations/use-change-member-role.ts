import {
  organizationsEnrollmentsListQueryKey,
  organizationsMembersRoleCreateMutation,
  organizationsMembersWorkListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** A team member's role, changed; the member lists read it again. */
export function useChangeMemberRole(orgId: string) {
  return useApiMutation({
    ...organizationsMembersRoleCreateMutation(),
    invalidateKeys: [
      organizationsEnrollmentsListQueryKey({ path: { org_id: orgId } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: orgId } }),
    ],
  })
}
