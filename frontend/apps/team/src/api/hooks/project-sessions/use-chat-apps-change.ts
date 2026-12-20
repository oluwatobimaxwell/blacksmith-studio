import {
  projectSessionsAppsCreate,
  projectSessionsAppsDestroy,
  projectSessionsCodebasesListQueryKey,
  useApiMutation,
} from '@blacksmith/api'
import { projectSessionsListsKeyPrefixes } from './session-keys'

/** The Studio apps a chat works on beside the repository: one added, or one taken off. Either answers with the chat. */
export function useChatAppsChange(sessionId: string) {
  const codebases = projectSessionsCodebasesListQueryKey({ path: { id: sessionId } })
  const add = useApiMutation({
    mutationFn: async (appId: string) =>
      (await projectSessionsAppsCreate({ path: { id: sessionId }, body: { app: appId }, throwOnError: true })).data,
    invalidateKeys: [...projectSessionsListsKeyPrefixes(), codebases],
  })
  const remove = useApiMutation({
    mutationFn: async (appId: string) =>
      (await projectSessionsAppsDestroy({ path: { id: sessionId, app_id: appId }, throwOnError: true })).data,
    invalidateKeys: [...projectSessionsListsKeyPrefixes(), codebases],
  })
  return {
    isPending: add.isPending || remove.isPending,
    add: add.mutate,
    remove: remove.mutate,
  }
}
