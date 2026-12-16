import { parseApiError } from '@blacksmith/api'

interface PagedQuery<T> {
  data?: { results: T[]; count: number; total_pages: number }
  isPending: boolean
  error: unknown
}

/** A page of a server-paginated list, as a list page reads it: its rows, how many pages and rows in all, and
 *  whether it is loading or failed. */
export function pagedResult<T>(query: PagedQuery<T>) {
  return {
    items: query.data?.results ?? [],
    pageCount: query.data?.total_pages ?? 1,
    total: query.data?.count ?? 0,
    isLoading: query.isPending,
    errorMessage: query.error ? parseApiError(query.error).message : null,
  }
}
