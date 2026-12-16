import { useState } from 'react'
import { Button, ConfirmModal, useToast } from '@blacksmith/ui-kit'
import { useCancelReview, type ReviewState } from '../github'

interface Props {
  projectId: string
  prNumber: number
  state: ReviewState
}

/**
 * Stopping a review, and being straight about what that means.
 *
 * The consequence differs by state and so does the copy. A queued
 * review has read nothing, so dropping it costs nothing. One already
 * reading cannot be interrupted — it is a single call into an agent —
 * so what stopping buys is that the result is thrown away instead of
 * posted. Saying "cancelled" and leaving the reader to discover a
 * review landing on their pull request afterwards is the confusion
 * this copy exists to prevent.
 */
const COPY: Record<ReviewState, { title: string; description: string }> = {
  queued: {
    title: 'Drop this review?',
    description: "It hasn't started reading yet, so nothing is lost. You can ask for it again whenever you're ready.",
  },
  reviewing: {
    title: 'Stop this review?',
    description:
      'It will finish what it is reading and then stop — nothing will be posted to the pull request. You can ask for a fresh review any time.',
  },
  cancelled: {
    title: 'Stop this review?',
    description: 'This one is already stopping.',
  },
}

export function CancelReviewButton({ projectId, prNumber, state }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const cancel = useCancelReview()
  const toast = useToast()
  const copy = COPY[state]

  if (state === 'cancelled') return null

  const confirm = () => {
    cancel.mutate(
      { path: { project_id: projectId, pr_number: prNumber } },
      {
        onSuccess: () => {
          setIsOpen(false)
          toast({
            intent: 'success',
            title: 'Review stopped',
            description: `Nothing will be posted to PR #${prNumber}.`,
          })
        },
        onError: () => {
          toast({
            intent: 'danger',
            title: "Couldn't stop the review",
            description: 'Try again in a moment.',
          })
        },
      },
    )
  }

  return (
    <>
      <Button variant="subtle" size="sm" onClick={() => setIsOpen(true)} isDisabled={cancel.isPending}>
        Stop review
      </Button>
      <ConfirmModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={confirm}
        isLoading={cancel.isPending}
        intent="danger"
        title={copy.title}
        description={copy.description}
        confirmLabel="Stop review"
        cancelLabel="Leave it running"
      />
    </>
  )
}
