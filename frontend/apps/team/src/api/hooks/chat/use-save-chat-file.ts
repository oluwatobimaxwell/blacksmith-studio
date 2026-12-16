import { useApiMutation, type BranchFileSaveRequest } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatWorkEndpoints } from './chat-work-endpoints'

/** Save a file edited in the studio into the ticket's or the chat's machine. Done on a worker: how it went comes on
 *  the project's channel, matched by the `save_id` this answers with. */
export function useSaveChatFile(target: ChatTarget) {
  const api = chatWorkEndpoints(target)
  return useApiMutation({ mutationFn: (body: BranchFileSaveRequest) => api.saveFile(body) })
}
