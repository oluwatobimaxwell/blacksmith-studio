import {
  projectsMembersListQueryKey,
  projectsMembersPartialUpdateMutation,
  projectsRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** The owner gives a member another discipline; the roster and the project's memberships follow. */
export function useChangeMemberDiscipline(projectId: string) {
  return useApiMutation({
    ...projectsMembersPartialUpdateMutation(),
    invalidateKeys: [
      projectsMembersListQueryKey({ path: { id: projectId } }),
      projectsRetrieveQueryKey({ path: { id: projectId } }),
    ],
  })
}
