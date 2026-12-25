import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { tasksRetrieveOptions } from '@blacksmith/api'

/** Reads these tickets ahead, so stepping to one shows it whole at once. */
export function usePrefetchTasks(taskIds: readonly (string | null | undefined)[]) {
  const client = useQueryClient()
  const key = taskIds.filter(Boolean).join(',')
  useEffect(() => {
    for (const id of key.split(',').filter(Boolean)) {
      void client.prefetchQuery(tasksRetrieveOptions({ path: { id } }))
    }
  }, [client, key])
}
