import {
  projectsMembersCandidatesListQueryKey,
  projectsMembersCreateMutation,
  projectsMembersListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** Owner assigns an enrolled org member to their project. */
export function useAssignProjectMember(projectId: string) {
  return useApiMutation({
    ...projectsMembersCreateMutation(),
    invalidateKeys: [
      projectsMembersListQueryKey({ path: { id: projectId } }),
      projectsMembersCandidatesListQueryKey({ path: { id: projectId } }),
    ],
  })
}
