import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'
import { useChatQuery } from './use-chat-query'

/** One file the agent changed, as the branch has it on the server: in the agent's tree while it writes, on the
 *  branch once it has pushed. There before any pull request is. */
export function useChatFileChange(target: ChatTarget, path: string | null | undefined) {
  const api = chatWorkEndpoints(target)
  return useChatQuery(target, {
    queryKey: api.fileChangeKey(path ?? ''),
    queryFn: ({ signal }) => api.fileChange(path ?? '', signal),
    enabled: Boolean(path),
    // Not found is an answer here: the panel falls back rather than waiting.
    retry: false,
  })
}
