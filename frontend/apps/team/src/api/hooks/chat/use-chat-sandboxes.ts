import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'

/** The chat's sandboxes and their last readings, for the first paint; the project's channel sends each change after. */
export function useChatSandboxes(target: ChatTarget) {
  const api = chatEndpoints(target)
  return useApiQuery({ queryKey: api.sandboxesKey, queryFn: ({ signal }) => api.sandboxes(signal) }).data ?? null
}
