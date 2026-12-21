import { useConversation } from '@blacksmith/common/queries/ai'
import { useIsMadeChat } from '@/stores'

/** A plain chat as the server has it; nothing for a new one until its first message makes it. */
export function usePlainChat(chatId: string) {
  return useConversation(useIsMadeChat(chatId) ? chatId : undefined)
}
