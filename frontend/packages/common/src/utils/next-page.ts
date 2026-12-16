/** The page after a paginated response, or none when it was the last: an infinite query's `getNextPageParam`. */
export function nextPage(lastPage: { next?: string | null; page?: number }): number | undefined {
  return lastPage.next ? (lastPage.page ?? 1) + 1 : undefined
}
