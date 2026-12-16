import type { CommentsFilter } from '../types'

/** The Comments panel's tabs, in order. */
export const COMMENTS_FILTERS: { value: CommentsFilter; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
]

/** What the panel says when a tab has no threads; `howToComment` is the artifact type's own line on starting one. */
export function commentsEmpty(filter: CommentsFilter, howToComment: string) {
  if (filter === 'resolved') {
    return {
      title: 'Nothing resolved yet',
      description: 'Comments you resolve, or whose edit you accept, gather here.',
    }
  }
  return { title: filter === 'open' ? 'No open comments' : 'No comments yet', description: howToComment }
}
