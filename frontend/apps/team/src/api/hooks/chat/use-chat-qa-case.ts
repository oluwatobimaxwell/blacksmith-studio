import { useApiQuery } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatQaEndpoints } from './chat-qa-endpoints'

/** One test case as its panel reads it: the case with its history, and the cases either side of it, by id and
 *  title. */
export function useChatQaCase(target: ChatTarget, caseId: string) {
  const api = chatQaEndpoints(target)
  const query = useApiQuery({
    queryKey: api.caseKey(caseId),
    queryFn: ({ signal }) => api.qaCase(caseId, signal),
    enabled: Boolean(caseId),
  })
  return { qaCase: query.data ?? null, isLoading: query.isLoading, isMissing: query.isError }
}
