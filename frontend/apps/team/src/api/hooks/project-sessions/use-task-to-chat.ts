import { projectSessionsTaskCreateMutation, useApiMutation, type ProjectSession } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'
import { projectSessionsListsKeyPrefixes } from './session-keys'
import type { SessionKind } from './session-kind'

/** A ticket dropped on the person's chats of a kind: theirs to own when nobody does, a teammate picked for it, and
 *  worked in a new chat with the ticket, and what the person added and the files they sent (uploaded for the
 *  ticket), as its first message. */
export function useTaskToChat(projectId: string, kind: SessionKind) {
  const mutation = useApiMutation({
    ...projectSessionsTaskCreateMutation(),
    invalidateKeys: [...projectSessionsListsKeyPrefixes(), ...taskInvalidationKeys()],
  })
  return {
    isPending: mutation.isPending,
    hand: (taskId: string, note: string, uploadIds: string[], callbacks?: Callbacks<ProjectSession>) =>
      mutation.mutate({ body: { project: projectId, kind, task: taskId, note, upload_ids: uploadIds } }, callbacks),
  }
}
