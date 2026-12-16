import { Flex } from '@chakra-ui/react'
import { Avatar, DrawerPanel, Text } from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'
import { getFirstName } from '../utils'
import type { ReviewSet } from './review-set'
import { ReviewRow } from './review-row'
import type { TaskHref } from './task-href'

interface Props {
  isOpen: boolean
  onClose: () => void
  projectId: string
  reviews: ReviewSet
  reviewer: Agent | null | undefined
  repoFullName?: string | null
  taskHref: TaskHref
}

/**
 * What is being reviewed right now, and what to do about it.
 *
 * The strip it opens from could say one sentence and offer one link.
 * It could not say whether a review was waiting or reading, how long
 * it had been going, or reach the second review when there were two —
 * it admitted to "+2 more" and then offered nothing for them. Every
 * one of those is a row here.
 *
 * It reads the same query the strip does, which the project socket
 * invalidates on every `pr_review.*` event, so it is live without
 * holding any state of its own.
 *
 * A review somebody has stopped stays on the list, below the ones
 * still running, until the pass notices and bows out. Dropping it on
 * the click would be quicker and would leave the reader wondering
 * whether it had really stopped.
 */
export function ReviewDrawer({ isOpen, onClose, projectId, reviews, reviewer, repoFullName, taskHref }: Props) {
  const name = getFirstName(reviewer?.name) || 'Your reviewer'

  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      placement="right"
      size="sm"
      eyebrow="Code review"
      title={reviews.title}
    >
      <Flex align="center" gap="sm" mb="md" minW={0}>
        <Avatar size="xs" name={reviewer?.name ?? name} src={reviewer?.avatar_url || undefined} />
        <Text fontSize="12.5px" color="ink.muted">
          {name} reviews every pull request on this project.
        </Text>
      </Flex>

      {reviews.rows.map((review) => (
        <ReviewRow
          key={review.prNumber}
          review={review}
          projectId={projectId}
          repoFullName={repoFullName}
          taskHref={taskHref}
        />
      ))}
    </DrawerPanel>
  )
}
