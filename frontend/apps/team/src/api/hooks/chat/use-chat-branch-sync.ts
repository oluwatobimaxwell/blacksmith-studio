import { useApiMutation } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'
import { useChatQuery } from './use-chat-query'

/** Where the machine stands against its branch on GitHub, as last read in it, for the first paint; the project's
 *  channel sends each new reading after. */
export function useChatBranchSync(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return useChatQuery(target, { queryKey: api.branchSyncKey, queryFn: ({ signal }) => api.branchSync(signal) }).data ?? null
}

/** Bring the machine and its branch on GitHub in step. Done on a worker: the result comes on the project's channel. */
export function useSyncChatBranch(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return useApiMutation({ mutationFn: () => api.syncBranch() })
}
