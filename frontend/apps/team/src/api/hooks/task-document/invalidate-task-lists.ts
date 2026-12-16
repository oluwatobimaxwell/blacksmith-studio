import type { QueryClient } from '@tanstack/react-query'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** A task was added or changed: every board, list and count that shows it reads it again. */
export function invalidateTaskLists(queryClient: QueryClient) {
  for (const queryKey of taskInvalidationKeys()) void queryClient.invalidateQueries({ queryKey })
}
