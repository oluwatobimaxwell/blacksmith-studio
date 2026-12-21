import { useApiMutation, type CodeNoteInputRequest, type DesignNoteStateEnum } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatCodeReviewEndpoints } from './chat-code-review-endpoints'
import { useChatQuery } from './use-chat-query'

const NONE: never[] = []

/** Every review comment on the ticket's or the chat's change, by file and line. */
export function useChatCodeReview(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatCodeReviewEndpoints(target)
  const query = useChatQuery(target, { queryKey: api.reviewKey, queryFn: ({ signal }) => api.review(signal), enabled })
  return { notes: query.data?.notes ?? NONE, isLoading: query.isLoading }
}

/** A comment on picked lines of the change, kept until it is resolved. */
export function useWriteCodeNote(target: ChatTarget) {
  const api = chatCodeReviewEndpoints(target)
  return useApiMutation({
    mutationFn: (body: CodeNoteInputRequest) => api.write(body),
    invalidateKeys: [[...api.reviewKey]],
  })
}

/** Reopen a comment, or resolve it. */
export function useMoveCodeNote(target: ChatTarget) {
  const api = chatCodeReviewEndpoints(target)
  return useApiMutation({
    mutationFn: ({ noteId, state }: { noteId: string; state: DesignNoteStateEnum }) => api.move(noteId, { state }),
    invalidateKeys: [[...api.reviewKey]],
  })
}
