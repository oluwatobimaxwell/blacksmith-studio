import {
  organizationsMembersProjectsListQueryKey,
  organizationsMembersWorkListQueryKey,
  organizationsDisciplinesListQueryKey,
  projectsMembersPartialUpdateMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Gives a workspace member another work discipline on one of its projects, from their page; their projects, the roster and
 *  the disciplines' holder counts read again. */
export function useChangeMemberProjectDiscipline(orgId: string, userId: number | null | undefined) {
  return useApiMutation({
    ...projectsMembersPartialUpdateMutation(),
    invalidateKeys: [
      organizationsMembersProjectsListQueryKey({ path: { org_id: orgId, user_id: userId ?? 0 } }),
      organizationsMembersWorkListQueryKey({ path: { org_id: orgId } }),
      organizationsDisciplinesListQueryKey({ path: { org_id: orgId } }),
    ],
  })
}
