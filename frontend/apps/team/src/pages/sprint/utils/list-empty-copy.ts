import type { BoardFilter } from '../hooks/use-board-filter'

/** One entry per filter so a title can never drift from its
 *  description. */
export const LIST_EMPTY_COPY: Record<BoardFilter, { title: string; description: string }> = {
  all: {
    title: 'No tasks yet',
    description: 'Add a task, or move one here.',
  },
  yours: {
    title: 'Nothing on your plate',
    description: 'No tasks on this sprint are assigned to you.',
  },
  review: {
    title: 'No reviews waiting',
    description: 'Nothing is in review right now.',
  },
  blocked: {
    title: 'Nothing blocked',
    description: 'No blocked tasks. Keep it that way.',
  },
}
