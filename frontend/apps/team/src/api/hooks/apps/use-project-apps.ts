import { projectsAppsListOptions, useApiQuery } from '@blacksmith/api'

/** The outside apps on for a project, whose tabs its studios add. */
export function useProjectApps(projectId: string) {
  return useApiQuery({
    ...projectsAppsListOptions({ path: { project_id: projectId } }),
    enabled: Boolean(projectId),
  })
}
