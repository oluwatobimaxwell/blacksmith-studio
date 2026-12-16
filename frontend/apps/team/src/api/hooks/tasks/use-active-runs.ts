import { tasksProjectsActiveRunsRetrieve, tasksProjectsActiveRunsRetrieveQueryKey, useApiQuery } from '@blacksmith/api'
import { toActiveRuns, type ActiveRunsSnapshot, type RawRunsSnapshot } from '@blacksmith/common/queries/tasks'

/**
 * Who was working on the project when the page opened. From then on the
 * project's channel sends the whole set whenever a run or its sandbox
 * changes; read the two together with `useLiveActiveRuns`.
 */
export function useActiveRuns(projectId: string | undefined) {
  return useApiQuery<ActiveRunsSnapshot>({
    enabled: !!projectId,
    queryKey: tasksProjectsActiveRunsRetrieveQueryKey({ path: { project_id: projectId ?? '' } }),
    queryFn: async () => {
      const { data } = await tasksProjectsActiveRunsRetrieve({
        throwOnError: true,
        path: { project_id: projectId ?? '' },
      })
      return toActiveRuns(data as RawRunsSnapshot)
    },
  })
}
