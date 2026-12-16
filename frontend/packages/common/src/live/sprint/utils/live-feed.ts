import type { PaginatedTaskActivityEventList } from '@blacksmith/api'
import type { LiveFeed } from '../types'

/**
 * A feed's page with the socket's latest word on it. The newest page is
 * replaced whole; a later page keeps its rows, which the reader asked
 * for by number, and takes the new count.
 */
export function liveFeed(
  sent: LiveFeed | undefined,
  db: PaginatedTaskActivityEventList | undefined,
): PaginatedTaskActivityEventList | undefined {
  if (!sent || !db) return db
  const isFirstPage = (db.page ?? 1) === 1
  return {
    ...db,
    count: sent.count,
    total_pages: Math.max(1, Math.ceil(sent.count / (db.page_size || sent.results.length || 1))),
    results: isFirstPage ? sent.results.slice(0, db.page_size || sent.results.length) : db.results,
  }
}
