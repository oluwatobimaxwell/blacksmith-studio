import { useQueryClient } from '@tanstack/react-query'
import { tasksPrRefreshCreateMutation, tasksRetrieveQueryKey, useApiMutation } from '@blacksmith/api'
import { track } from '../../measurement'
import { tasksListQueryKeyPrefix } from './use-tasks-list'

/**
 * Ask GitHub for a task's real PR state right now, ahead of the
 * half-hourly sweep.
 *
 * The stored status is webhook-fed, and a missed delivery leaves the
 * "done but not merged" banner accusing somebody of not shipping work
 * they shipped. This settles it on demand: the server re-reads the PR
 * and writes the answer down, and the invalidations here are what
 * make the banner drawn from the task list clear on the same click.
 */
export function useRefreshTaskPr() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...tasksPrRefreshCreateMutation(),
    invalidateKeys: [tasksListQueryKeyPrefix()],
    onSuccess: (data, variables) => {
      track('task_pr_status_refreshed', {
        task: variables.path.id,
        status: data.pull_request_status ?? 'unknown',
      })
      queryClient.invalidateQueries({
        queryKey: tasksRetrieveQueryKey({ path: { id: variables.path.id } }),
      })
    },
  })
}
