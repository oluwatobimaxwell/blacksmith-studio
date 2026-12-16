/**
 * The server's hard page ceiling
 * (`StandardPageNumberPagination.max_page_size`).
 *
 * Hooks whose callers read a result as a complete set — a sprint's
 * tasks, the caller's live sprints — ask for this rather than the
 * default 20 they would otherwise be silently truncated against. One
 * constant so a change to the ceiling is one edit, not a grep for the
 * number 100.
 */
export const MAX_PAGE_SIZE = 100

/**
 * What a caller of a paginated list hook chooses.
 *
 * `enabled` exists for surfaces that are mounted long before they are
 * looked at — a drawer, a modal — so the rows are fetched when they
 * are opened rather than on every page load.
 */
export interface PageParams {
  page?: number
  pageSize?: number
  enabled?: boolean
}
