import {
  projectsListQueryKey,
  projectsMembershipSetupCreateMutation,
  projectsRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/** Finishes setting up a team's project: joining it is all its setup is. */
export function useFinishProjectSetup(projectId: string) {
  return useApiMutation({
    ...projectsMembershipSetupCreateMutation(),
    invalidateKeys: [projectsRetrieveQueryKey({ path: { id: projectId } }), projectsListQueryKey()],
  })
}
