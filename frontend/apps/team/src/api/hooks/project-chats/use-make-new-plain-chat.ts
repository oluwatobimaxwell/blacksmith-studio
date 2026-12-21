import type { Callbacks } from '@blacksmith/common/utils'
import { newChatActions } from '@/stores'
import { useStartProjectChat } from './use-start-project-chat'

/** Making a project's new plain chat when its first message goes, with the id it was shown with. A chat made already
 *  goes straight on. */
export function useMakeNewPlainChat(projectId: string) {
  const starting = useStartProjectChat(projectId)
  return (chatId: string, callbacks: Callbacks<void>) => {
    if (!newChatActions.unmade(chatId)) return callbacks.onSuccess?.()
    starting.start(
      {
        onSuccess: () => {
          newChatActions.made(chatId)
          callbacks.onSuccess?.()
        },
        onError: callbacks.onError,
      },
      chatId,
    )
  }
}
