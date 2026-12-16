import { projectsDetectInstallationCreateMutation, projectsRetrieveQueryKey, useApiMutation } from '@blacksmith/api'

/**
 * Ask the backend to check whether the reviewer GitHub App is already
 * installed on the project repo's owner account. Sets
 * `github_installation_id` server-side if so, letting apprentices skip
 * the manual install flow when Lars is already wired up.
 */
export function useDetectInstallation(projectId: string | undefined) {
  return useApiMutation({
    ...projectsDetectInstallationCreateMutation(),
    invalidateKeys: [projectsRetrieveQueryKey({ path: { id: projectId ?? '' } })],
  })
}
