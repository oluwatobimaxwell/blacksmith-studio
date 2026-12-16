import { tasksListOptions, useApiQuery } from '@blacksmith/api'

interface UseSetAsideTasksArgs {
  sprintId: string | undefined
  /** Only fetch once the drawer is actually open — this is a rarely
   *  opened surface and shouldn't cost a request on every board load. */
  enabled?: boolean
}

/**
 * Work the sprint put down rather than finished: cancelled tasks plus
 * archived drafts (proposals rejected at kickoff). One server-side
 * filter rather than two requests — `?set_aside=true` is also the only
 * query that returns archived rows, so this is the sole way to see
 * them.
 */
export function useSetAsideTasks({ sprintId, enabled = true }: UseSetAsideTasksArgs) {
  return useApiQuery({
    ...tasksListOptions({
      query: { sprint_id: sprintId ?? '', set_aside: true },
    }),
    enabled: enabled && !!sprintId,
  })
}
