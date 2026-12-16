import type { CommentThreadView, CommentsFilter } from '../types'

/** The threads a filter shows. */
export function threadsIn<T extends Pick<CommentThreadView, 'isResolved'>>(threads: T[], filter: CommentsFilter): T[] {
  if (filter === 'all') return threads
  return threads.filter((thread) => thread.isResolved === (filter === 'resolved'))
}

/** How many threads each filter shows, for its tab. */
export function threadCounts(threads: Pick<CommentThreadView, 'isResolved'>[]): Record<CommentsFilter, number> {
  const resolved = threads.filter((thread) => thread.isResolved).length
  return { open: threads.length - resolved, resolved, all: threads.length }
}
