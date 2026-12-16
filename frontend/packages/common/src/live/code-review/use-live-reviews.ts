import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import { useActiveReviews } from '../../github/hooks/use-active-reviews'
import { useKeptById } from '../../hooks/use-kept-by-id'
import type { ActiveReview } from '../../github/utils/active-reviews-snapshot'
import type { CodeReviewEvent } from './types'
import { liveReviews } from './utils/live-reviews'

const NO_STEPS: [] = []
const reviewKey = (review: ActiveReview) => String(review.prNumber)

/**
 * What is being reviewed on the project, as it happens: the newest snapshot,
 * with each review's trail as the snapshot carried it. The steps a review
 * sends as it goes are followed by `useLiveReviewSteps`, only where one is
 * drawn: taken here, every step of every review would redraw every page
 * asking whether anything is being reviewed.
 */
export function useLiveReviews(projectId: string) {
  const { data, isLoading } = useActiveReviews(projectId)
  const { messages: snapshots } = useWebsocket<CodeReviewEvent, never>(
    ChannelKind.Project,
    projectId,
    EventType.CodeReview,
    { limit: 1 },
  )
  const fresh = useMemo(() => liveReviews(data, snapshots, NO_STEPS), [data, snapshots])
  // A review that did not change keeps its object, and an unchanged snapshot its list.
  const reviews = useKeptById(fresh, reviewKey) as ActiveReview[]
  return { reviews, isLoading }
}
