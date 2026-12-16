import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** The pull request and its CI checks as last read from GitHub, for the first paint; the project's channel sends
 *  each change after. */
export function useChatPrStatus(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return (
    useApiQuery({ queryKey: api.prStatusKey, queryFn: ({ signal }) => api.prStatus(signal) }).data?.pull_request ?? null
  )
}
