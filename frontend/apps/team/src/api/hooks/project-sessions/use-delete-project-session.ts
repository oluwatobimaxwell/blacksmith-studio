import { projectSessionsDestroyMutation, useApiMutation } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import { projectSessionsListsKeyPrefixes } from './session-keys'

/** A chat out of the history, its session ended and its sandbox taken away. */
export function useDeleteProjectSession() {
  const mutation = useApiMutation({
    ...projectSessionsDestroyMutation(),
    invalidateKeys: projectSessionsListsKeyPrefixes(),
  })
  return {
    ...mutation,
    remove: (sessionId: string, callbacks?: Callbacks<void>) => mutation.mutate({ path: { id: sessionId } }, callbacks),
  }
}
