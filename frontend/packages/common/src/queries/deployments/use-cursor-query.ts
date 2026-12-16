import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useApiQuery } from '@blacksmith/api'

interface Options<T> {
  queryKey: QueryKey
  /** Reads what comes after `after`, the cursor of what is held, or from the start for none. */
  read: (after: number, signal: AbortSignal) => Promise<T>
  cursorOf: (held: T) => number
  /** The fresh read added to what is held. */
  merge: (held: T | undefined, fresh: T) => T
  enabled: boolean
}

/** Something that grows, such as a log, each read asking only for what comes after the cursor of what is held and
 *  added to it. */
export function useCursorQuery<T>({ queryKey, read, cursorOf, merge, enabled }: Options<T>) {
  const queryClient = useQueryClient()
  return useApiQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const held = queryClient.getQueryData<T>(queryKey)
      return merge(held, await read(held ? cursorOf(held) : 0, signal))
    },
    enabled,
  })
}
