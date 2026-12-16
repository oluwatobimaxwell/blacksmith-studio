import { sprintsActivityListOptions, useApiQuery } from '@blacksmith/api'

interface UseSprintActivityOptions {
  sprintId: string | undefined
  /** Rows to pull. Keeps the payload to what the caller renders
   *  rather than fetching a sprint's whole audit log. */
  pageSize: number
}

/**
 * Sprint-wide audit feed, newest first — every task's events plus the
 * sprint's own lifecycle rows.
 *
 * Distinct from `useTaskActivity`, which is scoped to one task. The
 * dashboard wants the stream across the whole sprint, which is what
 * `SprintEvent.sprint` was always able to answer.
 */
export function useSprintActivity({ sprintId, pageSize }: UseSprintActivityOptions) {
  return useApiQuery({
    ...sprintsActivityListOptions({
      path: { id: sprintId ?? '' },
      query: { page_size: pageSize },
    }),
    enabled: !!sprintId,
  })
}
