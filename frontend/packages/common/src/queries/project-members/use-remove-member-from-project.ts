import {
  organizationsMembersProjectsListQueryKey,
  organizationsMembersWorkListQueryKey,
  projectsMembersDestroyMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Takes a workspace member off one of its projects, from their page; their projects and the roster read again. */
export function useRemoveMemberFromProject(orgId: string, userId: number | null | undefined) {
  return useApiMutation({
    ...projectsMembersDestroyMutation(),
    invalidateKeys: [
      organizationsMembersProjectsListQueryKey({ path: { org_id: orgId, user_id: userId ?? 0 } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: orgId } }),
    ],
  })
}
