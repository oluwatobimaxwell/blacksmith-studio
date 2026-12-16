import { useCallback, useMemo, useState } from 'react'

/** How the rest of a long list is reached. */
export type RecordPagingMode = 'pages' | 'scroll' | 'more'

/** How many pages `total` rows make at `pageSize` each. Always at
 *  least one, so an empty list still has a page to be on. */
export function pageCountFor(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1
  return Math.max(1, Math.ceil(total / pageSize))
}

/** The rows on `page`, clamped to the pages that exist. */
export function pageSlice<T>(items: T[], page: number, pageSize: number): T[] {
  if (pageSize <= 0) return items
  const last = pageCountFor(items.length, pageSize)
  const safePage = Math.min(Math.max(page, 1), last)
  const start = (safePage - 1) * pageSize
  return items.slice(start, start + pageSize)
}

export interface ClientPaging<T> {
  rows: T[]
  page: number
  pageCount: number
  /** 1-based index of the first and last row on screen, for the
   *  "1–20 of 84" line. */
  from: number
  to: number
  hasMore: boolean
  goToPage: (page: number) => void
  showMore: () => void
}

/**
 * Windowing for a list that already holds every row.
 *
 * Two shapes, because the two ways of reaching the rest of a list
 * want different state: `pages` moves a window along the array,
 * `scroll` and `more` grow it from the top. Callers that fetch a page
 * at a time don't use this at all — they pass their own page and
 * their own rows.
 */
export function useClientPaging<T>(items: T[], pageSize: number | undefined, mode: RecordPagingMode): ClientPaging<T> {
  const size = pageSize && pageSize > 0 ? pageSize : 0
  const [page, setPage] = useState(1)
  const [shown, setShown] = useState(size)

  const pageCount = size ? pageCountFor(items.length, size) : 1
  // Clamp rather than reset: rows disappearing under a reader (a
  // revoked invite, a filter) should leave them on the last page
  // that still exists, not send them back to the first.
  const safePage = Math.min(page, pageCount)

  const rows = useMemo(() => {
    if (!size) return items
    if (mode === 'pages') return pageSlice(items, safePage, size)
    return items.slice(0, Math.max(shown, size))
  }, [items, size, mode, safePage, shown])

  const goToPage = useCallback((next: number) => setPage(next), [])
  const showMore = useCallback(() => setShown((current) => Math.max(current, size) + size), [size])

  const from = items.length === 0 ? 0 : mode === 'pages' ? (safePage - 1) * size + 1 : 1
  const to = mode === 'pages' ? from + rows.length - 1 : rows.length

  return {
    rows,
    page: safePage,
    pageCount,
    from,
    to: Math.max(to, 0),
    hasMore: !!size && mode !== 'pages' && rows.length < items.length,
    goToPage,
    showMore,
  }
}
