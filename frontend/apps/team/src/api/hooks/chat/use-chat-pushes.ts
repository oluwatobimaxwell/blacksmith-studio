import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'
import { useChatQuery } from './use-chat-query'

/** The pushes to the ticket's or the chat's branch, a reply at a time, newest first, each with what it was asked. */
export function useChatPushes(target: ChatTarget, { enabled }: { enabled: boolean }) {
  const api = chatWorkEndpoints(target)
  return useChatQuery(target, { queryKey: api.pushesKey, queryFn: ({ signal }) => api.pushes(signal), enabled })
}
