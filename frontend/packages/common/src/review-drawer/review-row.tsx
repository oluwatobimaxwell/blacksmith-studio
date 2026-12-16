import { Link as RouterLink } from 'react-router-dom'
import { Box, Flex } from '@chakra-ui/react'
import { Link, Text } from '@blacksmith/ui-kit'
import type { ActiveReview } from '../github'
import type { TaskHref } from './task-href'
import { CancelReviewButton } from './cancel-review-button'
import { LiveReviewActivity } from './live-review-activity'

interface Props {
  review: ActiveReview
  taskHref: TaskHref
  projectId: string
  repoFullName?: string | null
}

/**
 * One review in flight: what it is, what it is doing, where the work
 * lives, and how to stop it.
 *
 * The task link is the whole reason the drawer exists rather than a
 * tooltip — the strip could only ever reach the *first* review's task,
 * and a project with two in flight left the second one unreachable.
 *
 * The steps are the answer to the question the row could not answer
 * before: a read is minutes long, and "reading the change, 4:12" is
 * the same row whether the pass is working or wedged.
 */
export function ReviewRow({ review, projectId, repoFullName, taskHref }: Props) {
  const hasTask = Boolean(review.taskId && review.sprintId)

  return (
    <Flex
      direction="column"
      gap="md"
      py="md"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      _last={{ borderBottomWidth: 0 }}
    >
      <Flex align="center" gap="sm" minW={0}>
        <Text fontSize="14px" fontWeight={600} color="ink">
          PR #{review.prNumber}
        </Text>
        {repoFullName && (
          <Link
            href={`https://github.com/${repoFullName}/pull/${review.prNumber}`}
            isExternal
            fontSize="12px"
            color="accent.text"
          >
            View on GitHub
          </Link>
        )}
      </Flex>

      <LiveReviewActivity review={review} projectId={projectId} />

      <Flex align="center" gap="md" wrap="wrap">
        {hasTask ? (
          <Link
            as={RouterLink}
            to={taskHref(review.sprintId!, review.taskId!)}
            fontSize="13px"
            fontWeight={500}
            color="accent.text"
          >
            Open the task
          </Link>
        ) : (
          // An ad-hoc pull request nobody's ticket owns. Said plainly
          // rather than shown as a dead link.
          <Text fontSize="12.5px" color="ink.muted">
            Not linked to a task on this project.
          </Text>
        )}
        <Box ml="auto">
          <CancelReviewButton projectId={projectId} prNumber={review.prNumber} state={review.state} />
        </Box>
      </Flex>
    </Flex>
  )
}
