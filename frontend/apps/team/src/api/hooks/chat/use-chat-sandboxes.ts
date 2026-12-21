import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

/** The chat's sandboxes and their last readings, for the first paint; the project's channel sends each change after. */
export function useChatSandboxes(target: ChatTarget) {
  const api = chatEndpoints(target)
  return useChatQuery(target, { queryKey: api.sandboxesKey, queryFn: ({ signal }) => api.sandboxes(signal) }).data ?? null
}
