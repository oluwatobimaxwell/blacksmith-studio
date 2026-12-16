import { projectsSprintStudioRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The project's sprints still being planned, newest first. */
export function useSprintDrafts(projectId: string) {
  return useApiQuery({
    ...projectsSprintStudioRetrieveOptions({ path: { project_id: projectId } }),
    enabled: Boolean(projectId),
  })
}
