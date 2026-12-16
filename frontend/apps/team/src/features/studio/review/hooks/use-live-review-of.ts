import { useLiveReviews } from '@blacksmith/common/live'
import type { ActiveReview } from '@blacksmith/common/github'

/** The code review running on this pull request, as it goes; null when none is, or there is no pull request. */
export function useLiveReviewOf(projectId: string, prNumber: number | null): ActiveReview | null {
  const { reviews } = useLiveReviews(projectId)
  return prNumber === null ? null : (reviews.find((review) => review.prNumber === prNumber) ?? null)
}
