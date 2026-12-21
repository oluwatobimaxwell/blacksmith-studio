import { useApiMutation, type Result8CfEnum } from '@blacksmith/api'
import { taskQueryKeyPrefix } from '../tasks/run-keys'
import type { ChatTarget } from './chat-target'
import { chatDesignEndpoints } from './chat-design-endpoints'
import { useChatQuery } from './use-chat-query'

/** Whether the ticket or the chat needs a design review, every verdict on it, newest first, and its notes. */
export function useChatDesignReview(target: ChatTarget, { enabled = true }: { enabled?: boolean } = {}) {
  const api = chatDesignEndpoints(target)
  const query = useChatQuery(target, { queryKey: api.reviewKey, queryFn: ({ signal }) => api.review(signal), enabled })
  return { state: query.data ?? null, isLoading: query.isLoading }
}

interface Verdict {
  result: Result8CfEnum
  note?: string
  uploadIds?: string[]
}

/** Approve how the change looks, or ask for changes with what to change and any screenshots. A ticket's verdict
 *  moves the ticket too. */
export function useGiveDesignReview(target: ChatTarget) {
  const api = chatDesignEndpoints(target)
  return useApiMutation({
    mutationFn: ({ result, note = '', uploadIds = [] }: Verdict) => api.give({ result, note, upload_ids: uploadIds }),
    invalidateKeys: [[...api.reviewKey], ...(target.kind === 'task' ? [taskQueryKeyPrefix()] : [])],
  })
}
