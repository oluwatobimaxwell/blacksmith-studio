import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** Every review pass on the pull request, newest first, from the rounds kept rather than GitHub's comments. */
export function useChatReviews(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatWorkEndpoints(target)
  return useApiQuery({ queryKey: api.reviewsKey, queryFn: ({ signal }) => api.reviews(signal), enabled })
}
