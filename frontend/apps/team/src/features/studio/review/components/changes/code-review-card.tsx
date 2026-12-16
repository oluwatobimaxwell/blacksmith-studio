import { ExternalLink, ScanSearch } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { Badge, Button, Flex, Link, Surface, Text } from '@blacksmith/ui-kit'
import { reviewBlockedReason } from '@/features/task-detail/utils'
import { REVIEW_INTENT, reviewDraft } from '../../utils/review-stage'

interface Props {
  task: Task
  /** Opens the chat beside the page, its quick actions narrowed to `query`. */
  onAsk: (query: string) => void
}

/** At the foot of the changed files: how the ticket's code review stands, what to do about it, and the way to do it,
 *  the review's own actions opened in the chat beside the page; the button says what to do where there is one. Nothing
 *  on a plan with no review. */
export function CodeReviewCard({ task, onAsk }: Props) {
  const review = reviewDraft(task.latest_review_result, reviewBlockedReason(task))
  if (!review) return null
  const hasRead = review.standing === 'done' || review.standing === 'stuck'
  return (
    <Surface tone="paper" size="sm" borderWidth="1px" borderColor="border.subtle" borderRadius="lg">
      <Flex direction="column" gap="sm">
        <Flex align="center" justify="space-between" gap="sm">
          <Flex align="center" gap="6px" color="ink.muted">
            <ScanSearch size={13} aria-hidden />
            <Text as="span" variant="eyebrow" color="ink.faint">
              Code review
            </Text>
          </Flex>
          <Badge intent={REVIEW_INTENT[review.standing]}>{review.value}</Badge>
        </Flex>
        <Flex direction="column" gap="2px">
          {review.actionQuery === null && (
            <Text fontSize="13px" fontWeight={600} color="ink">
              {review.title}
            </Text>
          )}
          <Text fontSize="12px" color="ink.muted" lineHeight="1.5">
            {review.hint}
          </Text>
        </Flex>
        {review.actionQuery !== null && (
          <Button
            size="sm"
            variant={review.standing === 'stuck' ? 'primary' : 'secondary'}
            onClick={() => onAsk(review.actionQuery ?? '')}
          >
            {review.title}
          </Button>
        )}
        {hasRead && task.github_pr_url && (
          <Link
            href={task.github_pr_url}
            isExternal
            fontSize="12px"
            display="inline-flex"
            alignItems="center"
            gap="4px"
          >
            Read it on the pull request <ExternalLink size={11} aria-hidden />
          </Link>
        )}
      </Flex>
    </Surface>
  )
}
