import type { ReactNode } from 'react'
import type { StudioBranch } from '../../utils/studio-branch'
import { useLiveReviewOf } from '../hooks/use-live-review-of'
import { ReviewingRow } from './reviewing-row'

interface Props {
  projectId: string
  work: StudioBranch
  /** In the chat, a card of its own saying the review runs in a session beside it; on the pull request, a line. */
  isCard?: boolean
  /** In its place while no review runs. */
  idle?: ReactNode
}

/** While the pull request is being reviewed: the review, live, opening in a tab of its own; `idle` otherwise. */
export function ReviewingLine({ projectId, work, isCard = false, idle = null }: Props) {
  const review = useLiveReviewOf(projectId, work.prNumber)
  return review ? <ReviewingRow projectId={projectId} work={work} review={review} isCard={isCard} /> : idle
}
