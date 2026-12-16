import { useLiveReviews } from '../../live/code-review/use-live-reviews'

/** Whether the pull request is being reviewed, or waiting to be, right now. */
export function useIsUnderReview(projectId: string, prNumber: number | null | undefined): boolean {
  const { reviews } = useLiveReviews(projectId)
  return !!prNumber && reviews.some((review) => review.prNumber === prNumber)
}
