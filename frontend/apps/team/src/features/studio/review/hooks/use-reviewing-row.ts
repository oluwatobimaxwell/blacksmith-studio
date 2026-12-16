import { useLiveReviewSteps } from '@blacksmith/common/live'
import type { ActiveReview } from '@blacksmith/common/github'
import { REVIEW_STATE_COPY } from '@blacksmith/common/review-drawer'
import type { StudioBranch } from '../../utils/studio-branch'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'
import { reviewingCopy } from '../utils/reviewing-copy'
import { THE_REVIEWER } from '@/shared/utils'

/** A review running on the pull request, as its line says it: who, what they are doing this moment, and where its
 *  tab opens. */
export function useReviewingRow(projectId: string, work: StudioBranch, review: ActiveReview, isCard: boolean) {
  const steps = useLiveReviewSteps(projectId, review)
  const isReading = review.state === 'reviewing'
  // The step it took last, or what its state means before it has taken one.
  const doing = steps.at(-1)?.line ?? REVIEW_STATE_COPY[review.state].label
  return {
    ...THE_REVIEWER,
    isReading,
    ...reviewingCopy({ prNumber: review.prNumber, isReading, doing }, isCard),
    open: useOpenStudioTab(work.target, 'reviewer'),
  }
}
