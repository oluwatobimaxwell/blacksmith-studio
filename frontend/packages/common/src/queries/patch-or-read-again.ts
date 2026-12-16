import type { QueryClient, QueryKey } from '@tanstack/react-query'

/** A query's data changed as a pushed message says: by `next` when it can tell, or read again when it returns null.
 *  Nothing while the query holds nothing yet, as its first read is on its way. */
export function patchOrReadAgain<T>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  next: (held: T) => T | null,
  readAgain: () => void,
): void {
  const held = queryClient.getQueryData<T>(queryKey)
  if (held === undefined) return
  const changed = next(held)
  if (changed === null) readAgain()
  else if (changed !== held) queryClient.setQueryData(queryKey, changed)
}
