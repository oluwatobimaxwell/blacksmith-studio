/** The DRF pagination envelope every list comes in. */
export function paginated<T>(results: T[], pageSize = 20) {
  return {
    count: results.length,
    total_pages: 1,
    page: 1,
    page_size: pageSize,
    next: null,
    previous: null,
    results,
  }
}
