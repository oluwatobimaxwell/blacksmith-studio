import { tasksMineListOptions, useApiQuery, type TasksMineListData } from '@blacksmith/api'

export type MyTasksState = 'open' | 'done'
export type MyTaskStatus = NonNullable<TasksMineListData['query']['status']>

interface UseMyTasksListArgs {
  projectId: string | undefined
  state: MyTasksState
  page: number
  sprintId?: string
  status?: MyTaskStatus
}

/** One page of the caller's tasks on a project, open or done, across
 *  every sprint or in one, in any status or one. */
export function useMyTasksList({ projectId, state, page, sprintId, status }: UseMyTasksListArgs) {
  return useApiQuery({
    ...tasksMineListOptions({
      query: {
        project_id: projectId ?? '',
        state,
        page,
        ...(sprintId ? { sprint_id: sprintId } : {}),
        ...(status ? { status } : {}),
      },
    }),
    enabled: !!projectId,
  })
}
