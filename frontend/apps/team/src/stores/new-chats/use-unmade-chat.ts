import { useNewChatsStore, type NewChat } from './new-chats-store'
import { unmadeOf } from './unmade-of'

/** The new chat of this id while it is not made yet, for what it shows and reads before then; null for any other. */
export function useUnmadeChat(chatId: string): NewChat | null {
  return useNewChatsStore((state) => unmadeOf(state, chatId))
}
