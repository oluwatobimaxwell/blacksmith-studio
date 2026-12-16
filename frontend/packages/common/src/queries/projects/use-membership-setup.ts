import { projectsMembershipSetupCreateMutation, projectsRetrieveQueryKey, useApiMutation } from '@blacksmith/api'

/** A member's answers on joining saved, which joins them; the project's memberships follow. */
export function useMembershipSetup(projectId: string) {
  return useApiMutation({
    ...projectsMembershipSetupCreateMutation(),
    invalidateKeys: [projectsRetrieveQueryKey({ path: { id: projectId } })],
  })
}
