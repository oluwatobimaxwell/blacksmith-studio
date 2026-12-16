import { projectsTestEnvironmentRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** Where design review looks for this project, and whether that site can be shown in a frame. */
export function useTestEnvironment(projectId: string | undefined) {
  const query = useApiQuery({
    ...projectsTestEnvironmentRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
  return { environment: query.data ?? null, isLoading: query.isLoading }
}
