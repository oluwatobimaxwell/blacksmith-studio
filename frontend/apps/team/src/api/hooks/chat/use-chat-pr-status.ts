import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'
import { useChatQuery } from './use-chat-query'

/** The pull request and its CI checks as last read from GitHub, for the first paint; the project's channel sends
 *  each change after. */
export function useChatPrStatus(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return (
    useChatQuery(target, { queryKey: api.prStatusKey, queryFn: ({ signal }) => api.prStatus(signal) }).data?.pull_request ?? null
  )
}
