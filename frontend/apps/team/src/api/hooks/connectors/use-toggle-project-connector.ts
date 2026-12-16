import {
  projectsConnectorsListQueryKey,
  projectsConnectorsPartialUpdateMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Turn a workspace connector on or off for a project. */
export function useToggleProjectConnector(projectId: string) {
  return useApiMutation({
    ...projectsConnectorsPartialUpdateMutation(),
    invalidateKeys: [projectsConnectorsListQueryKey({ path: { project_id: projectId } })],
  })
}
