import {
  projectsMembersCandidatesListQueryKey,
  projectsMembersDestroyMutation,
  projectsMembersListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** Owner removes a member — soft delete, reactivates on re-assign. */
export function useRemoveProjectMember(projectId: string) {
  return useApiMutation({
    ...projectsMembersDestroyMutation(),
    invalidateKeys: [
      projectsMembersListQueryKey({ path: { id: projectId } }),
      projectsMembersCandidatesListQueryKey({ path: { id: projectId } }),
    ],
  })
}
