import {
  projectSessionsRequestReviewCreateMutation,
  projectSessionsTicketsListQueryKey,
  useApiMutation,
} from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** Lars asked to review the chat's pull request, its tickets moving into review with it. */
export function useRequestChatReview(sessionId: string) {
  const mutation = useApiMutation({
    ...projectSessionsRequestReviewCreateMutation(),
    invalidateKeys: [projectSessionsTicketsListQueryKey({ path: { id: sessionId } }), ...taskInvalidationKeys()],
  })
  return {
    isPending: mutation.isPending,
    request: (callbacks?: Callbacks<unknown>) => mutation.mutate({ path: { id: sessionId } }, callbacks),
  }
}
