import { sprintsBacklogRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** The project's backlog, where its tasks wait for a sprint. Made the first time it is asked for. */
export function useProjectBacklog(projectId: string | undefined) {
  return useApiQuery({
    ...sprintsBacklogRetrieveOptions({ query: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
}
