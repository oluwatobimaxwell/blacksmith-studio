import { type ReactNode } from 'react'
import { ConfirmModal, useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useReRequestReview } from '../queries/tasks'
import { reviewRequestWords } from './review-request-words'

interface UseReviewRequestArgs {
  task: Task
  /** The reviewer's first name, so the copy names the person who
   *  actually reads the PR. */
  reviewerName: string
}

interface ReviewRequest {
  open: () => void
  dialog: ReactNode
}

/** Asking for a review, the first or another. Confirmed first — it puts a job on
 *  someone's queue, and an accidental click is a wasted round. */
export function useReviewRequest({ task, reviewerName }: UseReviewRequestArgs): ReviewRequest {
  const modal = useDisclosure()
  const reReview = useReRequestReview()
  const toast = useToast()
  const words = reviewRequestWords(task, reviewerName)

  const confirm = () =>
    reReview.mutate(task.id, {
      onSuccess: () => {
        toast({
          intent: 'success',
          title: 'Review requested',
          description: words.queued,
        })
        modal.onClose()
      },
      onError: (err) =>
        toast({
          intent: 'danger',
          title: 'Could not request review',
          description: err.message,
        }),
    })

  return {
    open: modal.onOpen,
    dialog: (
      <ConfirmModal
        isOpen={modal.isOpen}
        onClose={modal.onClose}
        onConfirm={confirm}
        isLoading={reReview.isPending}
        title={words.title}
        description={words.description}
        confirmLabel="Request review"
      />
    ),
  }
}
