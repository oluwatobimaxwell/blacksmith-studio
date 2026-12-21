import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

/** What the chat's branch changed, file by file with its diff: the whole branch, or one push's on its own. Not read
 *  while `enabled` is false. */
export function useChatChanges(
  target: ChatTarget,
  push: string | null = null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const api = chatEndpoints(target)
  return useChatQuery(target, {
    queryKey: api.changesKey(push),
    queryFn: ({ signal }) => api.changes(push, signal),
    retry: false,
    enabled,
  })
}
