import {
  projectSessionsTicketsCreateMutation,
  projectSessionsTicketsListQueryKey,
  useApiMutation,
  type TaskMessage,
} from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** A ticket handed to the codebase chat it is picked in: claimed, started, and its brief sent with what the person
 *  wrote. */
export function useHandInTicket(sessionId: string) {
  const mutation = useApiMutation({
    ...projectSessionsTicketsCreateMutation(),
    invalidateKeys: [projectSessionsTicketsListQueryKey({ path: { id: sessionId } }), ...taskInvalidationKeys()],
  })
  return {
    isPending: mutation.isPending,
    handIn: (taskId: string, note: string, callbacks?: Callbacks<TaskMessage>) =>
      mutation.mutate({ path: { id: sessionId }, body: { task: taskId, note } }, callbacks),
  }
}
