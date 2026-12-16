import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** The pushes to the ticket's or the chat's branch, a reply at a time, newest first, each with what it was asked. */
export function useChatPushes(target: ChatTarget, { enabled }: { enabled: boolean }) {
  const api = chatWorkEndpoints(target)
  return useApiQuery({ queryKey: api.pushesKey, queryFn: ({ signal }) => api.pushes(signal), enabled })
}
