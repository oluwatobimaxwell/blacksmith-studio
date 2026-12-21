import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'
import { useChatQuery } from './use-chat-query'

/** Every review pass on the pull request, newest first, from the rounds kept rather than GitHub's comments. */
export function useChatReviews(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatWorkEndpoints(target)
  return useChatQuery(target, { queryKey: api.reviewsKey, queryFn: ({ signal }) => api.reviews(signal), enabled })
}
