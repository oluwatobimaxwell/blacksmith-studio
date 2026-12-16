import { projectsCreateMutation, projectsListQueryKey, useApiMutation } from '@blacksmith/api'

/**
 * POSTs a new project. Required fields: name, archetype, specialization,
 * setup_path. Optional: selected_repo_id (Path B). Invalidates the project
 * list so the projects page picks up the new record.
 */
export function useCreateProject() {
  return useApiMutation({
    ...projectsCreateMutation(),
    invalidateKeys: [projectsListQueryKey()],
  })
}
