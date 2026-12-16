import { projectSessionsCreateMutation, useApiMutation, type ProjectSession } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { projectSessionsListsKeyPrefixes } from './session-keys'
import type { SessionKind } from './session-kind'

/** A new, empty chat on the project, remembering the plain chat it is started from when one is named; the open session
 *  of the last one ends. */
export function useStartProjectSession(projectId: string, kind: SessionKind) {
  const mutation = useApiMutation({
    ...projectSessionsCreateMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
  return {
    ...mutation,
    start: (callbacks?: Callbacks<ProjectSession>, originChatId: string | null = null) =>
      mutation.mutate({ body: { project: projectId, kind, origin_conversation: originChatId } }, callbacks),
  }
}
