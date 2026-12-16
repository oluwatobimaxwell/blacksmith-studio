import {
  organizationsMembersProjectsListQueryKey,
  organizationsMembersWorkListQueryKey,
  projectsMembersCreateMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Puts a workspace member on one of its projects, from their page; their projects and the roster read again. */
export function useAddMemberToProject(orgId: string, userId: number | null | undefined) {
  return useApiMutation({
    ...projectsMembersCreateMutation(),
    invalidateKeys: [
      organizationsMembersProjectsListQueryKey({ path: { org_id: orgId, user_id: userId ?? 0 } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: orgId } }),
    ],
  })
}
