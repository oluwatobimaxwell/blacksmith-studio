import { keepPreviousData } from '@tanstack/react-query'
import type { ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { useChatQuery } from './use-chat-query'

interface Args {
  /** What is searched for; nothing is asked of the server for less than two characters. */
  query: string
  matchCase: boolean
  regex: boolean
}

/** The chat's code searched: its branch, or the default branch before it has one. The last results stay up while the
 *  next search is on its way, so the list does not blink as someone types. */
export function useChatCodeSearch(target: ChatTarget, { query, matchCase, regex }: Args) {
  const api = chatEndpoints(target)
  const asked = { q: query.trim(), match_case: matchCase, regex }
  return useChatQuery(target, {
    queryKey: api.searchKey(asked),
    queryFn: ({ signal }) => api.search(asked, signal),
    enabled: asked.q.length >= 2,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 30_000,
  })
}
