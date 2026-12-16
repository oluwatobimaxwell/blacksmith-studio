import { aiConversationsDestroyMutation, aiConversationsListQueryKey, useApiMutation } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'

/** A plain chat deleted, with everything said in it. */
export function useDeleteProjectChat() {
  const mutation = useApiMutation({
    ...aiConversationsDestroyMutation(),
    invalidateKeys: [aiConversationsListQueryKey()],
  })
  return {
    ...mutation,
    remove: (chatId: string, callbacks?: Callbacks<void>) => mutation.mutate({ path: { id: chatId } }, callbacks),
  }
}
