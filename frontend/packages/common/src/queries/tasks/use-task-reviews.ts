import { tasksReviewsListOptions, useApiQuery } from '@blacksmith/api'

interface UseTaskReviewsOptions {
  taskId: string | undefined
  enabled?: boolean
}

/**
 * Every review pass on this task's pull request, newest first.
 *
 * The rounds have been recorded since reviews existed — the summary,
 * every finding, the verdict and the commit each was read at — and
 * none of it had a way to reach a reader. The task carried one field,
 * `latest_review_result`, so somebody could see *that* changes were
 * requested and never *which*; the only place the reviewer's actual
 * words appeared was an email.
 *
 * Read from our own rounds rather than GitHub: a round survives a
 * force-push that would take the PR comments with it.
 */
export function useTaskReviews({ taskId, enabled = true }: UseTaskReviewsOptions) {
  return useApiQuery({
    ...tasksReviewsListOptions({ path: { id: taskId ?? '' } }),
    enabled: enabled && !!taskId,
  })
}
