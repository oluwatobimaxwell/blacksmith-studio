import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatQaEndpoints } from './chat-qa-endpoints'

/** The ticket's or the chat's QA checklist, and how many cases are left to pass. */
export function useChatQa(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatQaEndpoints(target)
  const query = useApiQuery({ queryKey: api.checklistKey, queryFn: ({ signal }) => api.checklist(signal), enabled })
  return { checklist: query.data ?? null, isLoading: query.isLoading, refetch: query.refetch }
}
