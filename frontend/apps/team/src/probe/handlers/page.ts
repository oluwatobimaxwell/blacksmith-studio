/** A list as the API pages it: one page holding everything. */
export function onePage<T>(results: T[]) {
  return { count: results.length, total_pages: 1, page: 1, page_size: Math.max(results.length, 1), results }
}
