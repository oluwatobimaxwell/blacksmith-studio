import { Flex } from '@chakra-ui/react'
import type { ActiveReview } from '../github'
import { ActivityLog } from '../activity-log'
import { ReviewStateLine } from './review-state-line'
import { useLiveReviewSteps } from '../live/code-review/use-live-review-steps'

interface Props {
  review: ActiveReview
  projectId: string
  /** Takes the height its parent leaves, the steps scrolling within it, rather than a box of its own size. */
  fill?: boolean
}

/** A review in flight, as it goes: whether it waits or reads and for how long, then every step it has taken, the ones
 *  the socket sends added as they come. */
export function LiveReviewActivity({ review, projectId, fill = false }: Props) {
  // The trail the snapshot carried, with the steps the socket has sent since.
  const steps = useLiveReviewSteps(projectId, review)
  return (
    <Flex direction="column" gap="md" minW={0} {...(fill ? { flex: 1, minH: 0 } : {})}>
      <ReviewStateLine state={review.state} since={review.since} />
      <ActivityLog steps={steps} isLive={review.state === 'reviewing'} fill={fill} />
    </Flex>
  )
}
