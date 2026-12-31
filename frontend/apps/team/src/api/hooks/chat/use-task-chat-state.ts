import {
  tasksChatCreateMutation,
  tasksChatRetrieveOptions,
  tasksChatRetrieveQueryKey,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'
import { chatEndpoints } from './chat-endpoints'
import { taskTarget } from './chat-target'

/** Whose a ticket's current chat is, as the reader sees it: theirs, or someone else's, which the ticket's assignee can
 *  start a chat of their own beside; and everyone who has worked on it. */
export function useTaskChatState(taskId: string) {
  return useApiQuery({ ...tasksChatRetrieveOptions({ path: { id: taskId } }), enabled: Boolean(taskId) }).data ?? null
}

/** Start the reader's own chat on the ticket, fresh, which becomes its current one. */
export function useStartOwnChat(taskId: string) {
  const api = chatEndpoints(taskTarget(taskId))
  const mutation = useApiMutation({
    ...tasksChatCreateMutation(),
    invalidateKeys: [tasksChatRetrieveQueryKey({ path: { id: taskId } }), api.messagesKey, api.historyKey],
  })
  return { start: () => mutation.mutate({ path: { id: taskId } }), isPending: mutation.isPending }
}
