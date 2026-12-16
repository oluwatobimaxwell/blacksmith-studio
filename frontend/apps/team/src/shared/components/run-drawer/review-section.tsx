import { Flex } from '@chakra-ui/react'
import type { ActiveReview } from '@blacksmith/common/github'
import { ReviewRow, type TaskHref } from '@blacksmith/common/review-drawer'
import { SectionHeading } from './section-heading'

interface Props {
  reviews: ActiveReview[]
  projectId: string
  repoFullName?: string | null
  taskHref: TaskHref
}

/** The pull requests under review. Nothing at all when there are none. */
export function ReviewSection({ reviews, projectId, repoFullName, taskHref }: Props) {
  if (reviews.length === 0) return null

  return (
    <Flex direction="column" gap="xs">
      <SectionHeading title="Reviews" count={reviews.length} />
      {reviews.map((review) => (
        <ReviewRow
          key={review.prNumber}
          review={review}
          projectId={projectId}
          repoFullName={repoFullName}
          taskHref={taskHref}
        />
      ))}
    </Flex>
  )
}
