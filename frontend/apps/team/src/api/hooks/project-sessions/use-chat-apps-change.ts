import {
  projectSessionsAppsCreate,
  projectSessionsAppsDestroy,
  useApiMutation,
} from '@blacksmith/api'
import { useQueryClient } from '@tanstack/react-query'
import type { Callbacks } from '@blacksmith/common/utils'
import { newChatActions } from '@/stores'
import { chatAppsKeys } from './chat-apps-keys'
import { newChatAppName } from './new-chat-app-name'

/** The Studio apps a chat works on beside the repository: one added, or one taken off. A new chat's are held with it
 *  until its first message makes it. */
export function useChatAppsChange(sessionId: string) {
  const keys = chatAppsKeys(sessionId)
  const queryClient = useQueryClient()
  const add = useApiMutation({
    mutationFn: async (appId: string) =>
      (await projectSessionsAppsCreate({ path: { id: sessionId }, body: { app: appId }, throwOnError: true })).data,
    invalidateKeys: keys,
  })
  const remove = useApiMutation({
    mutationFn: async (appId: string) =>
      (await projectSessionsAppsDestroy({ path: { id: sessionId, app_id: appId }, throwOnError: true })).data,
    invalidateKeys: keys,
  })
  return {
    isPending: add.isPending || remove.isPending,
    add: (appId: string, callbacks?: Callbacks<unknown>) => {
      const draft = newChatActions.unmade(sessionId)
      if (!draft) return add.mutate(appId, callbacks)
      newChatActions.addApp(sessionId, { id: appId, name: newChatAppName(queryClient, draft.projectId, appId) })
      callbacks?.onSuccess?.(undefined)
    },
    remove: (appId: string, callbacks?: Callbacks<unknown>) => {
      if (!newChatActions.unmade(sessionId)) return remove.mutate(appId, callbacks)
      newChatActions.removeApp(sessionId, appId)
      callbacks?.onSuccess?.(undefined)
    },
  }
}
