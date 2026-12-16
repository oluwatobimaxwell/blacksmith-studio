import { tasksListOptions, useApiQuery } from '@blacksmith/api'

/** A project's ticket by its code, such as S1-003; asked only while `enabled`. */
export function useTaskByCode(projectId: string, code: string, enabled = true) {
  const query = useApiQuery({
    ...tasksListOptions({ query: { project: projectId, code } }),
    enabled: enabled && Boolean(projectId && code),
  })
  return query.data?.results[0] ?? null
}
