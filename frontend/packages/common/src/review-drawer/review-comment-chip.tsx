import { Stamp } from 'lucide-react'
import { Button, Tooltip } from '@blacksmith/ui-kit'
import type { Comment } from '@blacksmith/api'
import { REVIEW_RESULT_META } from '../utils'
import { REVIEW_STATE_COPY, ReviewStateIcon } from './review-status'
import { useCommentReview } from './use-comment-review'

interface Props {
  comment: Comment
  taskId: string | undefined
}

/**
 * The review behind the comment that mentions it.
 *
 * A reader who has just read "I've left some notes on the PR" is
 * already asking the question this answers, and until now the only
 * way through was the Reviews list, which is a tab away and does not
 * say which of its rows is the one they were just told about.
 *
 * What it opens depends on what there is. While a pass is running it
 * is the live drawer, which says whether the reviewer is waiting or
 * reading and lets somebody stop it. Once a pass has landed it is
 * that round: the verdict, the reviewer's words and every finding.
 */
export function ReviewCommentChip({ comment, taskId }: Props) {
  const commentReview = useCommentReview(comment, taskId)
  if (!commentReview) return null

  if (commentReview.kind === 'live') {
    const { review, open } = commentReview
    const copy = REVIEW_STATE_COPY[review.state]
    return (
      <ChipButton
        label={`${copy.label} · open the review`}
        ariaLabel={`${copy.label} on PR #${review.prNumber}. Open the review.`}
        icon={<ReviewStateIcon state={review.state} />}
        onClick={open}
      >
        {copy.short}
      </ChipButton>
    )
  }

  const { round, open } = commentReview
  const meta = REVIEW_RESULT_META[round.result]
  const label = meta?.label ?? round.result

  return (
    <ChipButton
      label={`${label} · open this review`}
      ariaLabel={`${label}. Open this review.`}
      icon={<Stamp size={13} aria-hidden />}
      onClick={open}
    >
      {label}
    </ChipButton>
  )
}

/** The same small control either way, so the two states read as one
 *  affordance that changes its mind rather than two controls. */
function ChipButton({
  label,
  ariaLabel,
  icon,
  onClick,
  children,
}: {
  label: string
  ariaLabel: string
  icon: React.ReactElement
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip label={label} openDelay={300}>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClick}
        aria-label={ariaLabel}
        leftIcon={icon}
        h="auto"
        minW={0}
        py="none"
        px="xs"
        fontSize="12px"
        fontWeight={500}
        color="ink.muted"
        _hover={{ color: 'ink' }}
      >
        {children}
      </Button>
    </Tooltip>
  )
}
