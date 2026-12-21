import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

/** Every turn of the chat so far, oldest first. Not polled: changes arrive on the socket. */
export function useChatRuns(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatEndpoints(target)
  const query = useChatQuery(target, { queryKey: api.runsKey, queryFn: ({ signal }) => api.runs(signal), enabled })
  return { runs: query.data ?? [], isLoading: query.isLoading, errorMessage: query.errorMessage ?? null }
}
