import type { DesignReview } from '@blacksmith/api'

/** A design review's verdict in a word, and its colour. */
export function verdictOf(review: Pick<DesignReview, 'result'>) {
  return review.result === 'approved'
    ? { label: 'Approved', color: 'success' }
    : { label: 'Changes asked for', color: 'warning' }
}
