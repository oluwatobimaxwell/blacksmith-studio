import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

/** Every turn of the chat so far, oldest first. Not polled: changes arrive on the socket. */
export function useChatRuns(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatEndpoints(target)
  const query = useApiQuery({ queryKey: api.runsKey, queryFn: ({ signal }) => api.runs(signal), enabled })
  return { runs: query.data ?? [], isLoading: query.isLoading, errorMessage: query.errorMessage ?? null }
}
