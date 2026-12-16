import { useToast } from '@blacksmith/ui-kit'
import { useRequestChatReview } from '@/api/hooks/project-sessions'
import { THE_REVIEWER } from '@/shared/utils'

/** Asking the reviewer to review the chat's pull request, and saying when they could not be asked. */
export function useRequestReview(sessionId: string) {
  const toast = useToast()
  const review = useRequestChatReview(sessionId)
  return {
    ...THE_REVIEWER,
    isPending: review.isPending,
    request: () =>
      review.request({
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not send it for review', description: error.message }),
      }),
  }
}
